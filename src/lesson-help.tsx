import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { cloud } from './cloud'

const endpoint = '/api/lesson-help'
export function LessonHelp({id}: {id:string}) {
  const [enabled,setEnabled] = useState<boolean | null>(null)
  const [pending,setPending] = useState(false)
  const [text,setText] = useState('')
  const [error,setError] = useState('')
  useEffect(()=>{
    const controller = new AbortController()
    void fetch(endpoint,{signal:controller.signal,cache:'no-store'}).then(async result=>{
      if (!result.ok) return false
      const payload = await result.json()
      return payload.enabled === true
    }).then(setEnabled).catch(()=>{if (!controller.signal.aborted) setEnabled(false)})
    return ()=>controller.abort()
  },[])
  const ask = async () => {
    setPending(true)
    setError('')
    try {
      const session = cloud ? (await cloud.auth.getSession()).data.session : null
      const headers: Record<string,string> = {'content-type':'application/json'}
      if (session?.access_token) headers.authorization = 'Bearer '+session.access_token
      const response = await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({lessonId:id})})
      const result = await response.json()
      if (!response.ok || typeof result.text !== 'string') throw new Error(result.error || 'Ders açıklaması alınamadı.')
      setText(result.text)
    } catch (failure) {
      setError(failure instanceof SyntaxError || failure instanceof TypeError
        ? 'Ders asistanına bağlanılamadı.' : failure instanceof Error ? failure.message : 'Ders açıklaması alınamadı.')
    } finally {setPending(false)}
  }
  return <section className="panel lesson padded"><h2>Ders asistanı</h2>
    {enabled === false && <p>Ek açıklama ve örnekler Gemini bağlantısı yapıldığında açılır.</p>}
    {enabled === true && <button type="button" className="secondary" onClick={()=>void ask()} disabled={pending}>
      <Sparkles size={17}/> {pending ? 'Açıklama hazırlanıyor…' : 'Ek açıklama ve örnek al'}
    </button>}
    {error && <p className="mt-3" role="alert">{error}</p>}
    {text && <div className="mt-3 whitespace-pre-wrap" role="status">{text}</div>}
  </section>
}
