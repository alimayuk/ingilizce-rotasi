import bgLessons from '../src/data/bg-lessons.json' with {type:'json'}
import frenchLessons from '../src/data/fr-lessons.json' with {type:'json'}
import grammar from '../src/data/grammar.json' with {type:'json'}
import expanded from '../src/data/grammar-expanded.json' with {type:'json'}
import tenses from '../src/data/tenses.json' with {type:'json'}

const lessons = new Map([...grammar,...expanded,...tenses,...frenchLessons,...bgLessons].map(lesson=>[lesson.id,lesson]))
const model = 'gemini-3.1-flash-lite'
const generationTimeoutMs = 25_000
const loopback = new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const hostIsLocal = /^(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i

function json(response, status, body) {
  response.statusCode = status
  response.setHeader('Content-Type','application/json; charset=utf-8')
  response.setHeader('Cache-Control','no-store')
  response.end(JSON.stringify(body))
}
async function readBody(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) throw new Error('Invalid content type')
  let body = request.body
  if (body === undefined) {
    body = ''
    for await (const chunk of request) {
      body += chunk
      if (body.length > 256) throw new Error('Invalid length')
    }
  }
  if (typeof body === 'string') {
    if (body.length > 256) throw new Error('Invalid length')
    return JSON.parse(body)
  }
  return body
}
async function authenticatedUser(request, env, fetcher) {
  const accessToken = request.headers.authorization
  if (typeof accessToken !== 'string' || !/^Bearer [a-zA-Z0-9_.-]+$/.test(accessToken) || accessToken.length > 8192) return
  const base = new URL(env.VITE_SUPABASE_URL)
  if (base.protocol !== 'https:') return
  const response = await fetcher(new URL('/auth/v1/user',base), {
    headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,authorization:accessToken},
    signal:AbortSignal.timeout(3500),
    redirect:'error',
  })
  if (!response.ok) return
  const user = await response.json()
  if (typeof user.id === 'string' && !user.is_anonymous) return user.id
}
function promptFor(lesson) {
  const notes = JSON.stringify({title:lesson.title, summary:lesson.summary, usage:lesson.usage, contrast:lesson.compare})
  if(lesson.id.startsWith('bg-'))return 'Bulgarca öğretmenisin. Türkçe açıkla ve Kiril alfabesiyle iki Bulgarca örnek ve Türkçe çevirilerini ver. '+notes
  if(lesson.id.startsWith('fr-'))return 'Bir Fransızca öğretmenisin. Konuyu Türkçe açıkla, sık yapılan bir hatayı düzelt ve iki yeni Fransızca örnekle Türkçe çevirilerini yaz. Düz metin kullan. '+notes
  const activity = lesson.passage
    ? 'Ardından yeni bir kısa İngilizce metin ve ana fikri bulmak için Türkçe bir ipucu ver. '
    : 'Ardından iki özgün İngilizce örnek ve her örneğin Türkçe karşılığını yaz. '
  return 'Bir İngilizce öğretmenisin. Yalnızca aşağıdaki ders konusunu sade Türkçeyle 2–3 cümlede açıkla. '
    + activity
    + 'Dersin test sorularını veya cevaplarını tahmin etme. Düz metin yaz.\nDers bilgisi: ' + notes
}
export function createLessonHelp({env, local = false, fetcher = fetch}) {
  const busy = new Set()
  const lastCall = new Map()
  return async (request,response) => {
    const host = request.headers.host ?? ''
    if (local && (!loopback.has(request.socket?.remoteAddress) || !hostIsLocal.test(host))) {
      return json(response,404,{error:'Ders asistanı bulunamadı.'})
    }
    const configured = Boolean(env.GEMINI_API_KEY?.trim() && (local || (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY)))
    if (request.method === 'GET') return json(response,200,{enabled:configured})
    if (request.method !== 'POST') {
      response.setHeader('Allow','GET, POST')
      return json(response,405,{error:'Bu yöntem desteklenmiyor.'})
    }
    if (!configured) return json(response,503,{error:'Ders asistanı henüz yapılandırılmadı.'})
    if (request.headers['sec-fetch-site'] === 'cross-site' || (local && request.headers.origin && request.headers.origin !== 'http://'+host)) {
      return json(response,403,{error:'Bu kaynaktan istek kabul edilmiyor.'})
    }
    let payload
    try { payload = await readBody(request) } catch { return json(response,400,{error:'Ders isteği okunamadı.'}) }
    const lesson = payload && typeof payload === 'object' && Object.keys(payload).length === 1
      && typeof payload.lessonId === 'string' && lessons.get(payload.lessonId)
    if (!lesson) return json(response,400,{error:'Yardım almak için geçerli bir ders seç.'})
    let user
    try { user = local ? 'local' : await authenticatedUser(request,env,fetcher) }
    catch { return json(response,503,{error:'Oturum doğrulanamadı. Tekrar dene.'}) }
    if (!user) return json(response,401,{error:'Ders asistanını kullanmak için giriş yap.'})
    const now = Date.now()
    for (const [id,last] of lastCall) if (now-last >= 2500) lastCall.delete(id)
    if (busy.has(user) || lastCall.has(user)) return json(response,429,{error:'Biraz bekleyip tekrar dene.'})
    busy.add(user)
    lastCall.set(user,now)
    try {
      const result = await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
        method:'POST',
        headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_API_KEY.trim()},
        body:JSON.stringify({contents:[{role:'user',parts:[{text:promptFor(lesson)}]}],generationConfig:{maxOutputTokens:550,temperature:0.3}}),
        signal:AbortSignal.timeout(generationTimeoutMs),
        redirect:'error',
      })
      if (result.status === 429) return json(response,429,{error:'Gemini kullanım sınırına ulaşıldı. Daha sonra tekrar dene.'})
      if (result.status === 401 || result.status === 403) return json(response,503,{error:'Gemini anahtarı veya proje erişimi doğrulanamadı.'})
      if (!result.ok) return json(response,502,{error:'Gemini şu anda yanıt veremiyor.'})
      const data = await result.json()
      const text = data.candidates?.[0]?.content?.parts?.filter(part=>!part.thought && typeof part.text === 'string')
        .map(part=>part.text).join('\n').trim()
      return text ? json(response,200,{text:text.slice(0,2400)}) : json(response,502,{error:'Bu istek için bir ders açıklaması üretilemedi.'})
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.cause?.code === 'UND_ERR_CONNECT_TIMEOUT') {
        return json(response,504,{error:'Gemini zamanında yanıt vermedi. Tekrar dene.'})
      }
      return json(response,502,{error:'Gemini’ye ulaşılamadı. Tekrar dene.'})
    } finally { busy.delete(user) }
  }
}
