import { describe, expect, it, vi } from 'vitest'
import { createLessonHelp } from '../server/lesson-help.mjs'

const env = {GEMINI_API_KEY:'test-key', VITE_SUPABASE_URL:'https://test.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY:'test-public'}
async function call(handler, {method='POST', body, headers={}, ip='127.0.0.1'}={}) {
  const request = { method, body, socket:{remoteAddress:ip},
    headers:{host:'localhost:4173','content-type':'application/json',...headers} }
  const response = {statusCode:0,setHeader:vi.fn(),end:vi.fn()}
  await handler(request,response)
  return {status:response.statusCode, payload:JSON.parse(response.end.mock.calls[0][0])}
}
describe('Ders asistanı',()=>{
  it('anahtar yokken kapalı kalır',async()=>{
    const fetcher=vi.fn()
    const handler=createLessonHelp({env:{},local:true,fetcher})
    expect(await call(handler,{method:'GET'})).toMatchObject({status:200,payload:{enabled:false}})
    expect((await call(handler,{body:{lessonId:'g-conditional-mixed'}})).status).toBe(503)
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('kelime kartını, fazladan kullanıcı verisini ve çapraz kaynak isteğini kabul etmez',async()=>{
    const fetcher=vi.fn()
    const handler=createLessonHelp({env,local:true,fetcher})
    expect((await call(handler,{body:{lessonId:'ox3-ability'}})).status).toBe(400)
    expect((await call(handler,{body:{lessonId:'g-tag-questions',email:'a@example.invalid'}})).status).toBe(400)
    expect((await call(handler,{body:{lessonId:'g-tag-questions'},headers:{origin:'https://elsewhere.invalid'}})).status).toBe(403)
    expect((await call(handler,{body:{lessonId:'g-tag-questions'},ip:'192.0.2.1'})).status).toBe(404)
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('üretimde oturum doğrular ve Gemini’ye sadece ders notu gönderir',async()=>{
    const fetcher=vi.fn().mockResolvedValueOnce(Response.json({id:'local-user',email:'name@example.invalid'}))
      .mockResolvedValueOnce(Response.json({candidates:[{content:{parts:[{text:'Örnek İngilizce cümle.'}]}}]}))
    const handler=createLessonHelp({env,fetcher})
    expect((await call(handler,{body:{lessonId:'g-conditional-mixed'}})).status).toBe(401)
    const result=await call(handler,{body:{lessonId:'g-conditional-mixed'},headers:{authorization:'Bearer test.token'}})
    expect(result).toEqual({status:200,payload:{text:'Örnek İngilizce cümle.'}})
    expect(fetcher).toHaveBeenCalledTimes(2)
    const [url,options]=fetcher.mock.calls[1]
    expect(url).toContain('gemini-3.1-flash-lite:generateContent')
    expect(options.headers['x-goog-api-key']).toBe('test-key')
    expect(options.headers.authorization).toBeUndefined()
    expect(options.body).toContain('Karma koşul')
    expect(options.body).not.toContain('kısa İngilizce metin')
    expect(options.body).not.toContain('name@example.invalid')
    expect(options.body).not.toContain('test.token')
  })
  it('Gemini kota hatasını anlaşılır biçimde bildirir',async()=>{
    const handler=createLessonHelp({env,local:true,fetcher:vi.fn().mockResolvedValue(new Response(null,{status:429}))})
    expect(await call(handler,{body:{lessonId:'t-past-perfect'}})).toMatchObject({status:429,payload:{error:expect.stringContaining('kullanım sınırı')}})
  })
  it('zaman aşımını bağlantı hatasından ayrı bildirir',async()=>{
    const fetcher=vi.fn().mockRejectedValue(new DOMException('Request expired','TimeoutError'))
    const handler=createLessonHelp({env,local:true,fetcher})
    expect(await call(handler,{body:{lessonId:'t-past-perfect'}})).toMatchObject({
      status:504,payload:{error:expect.stringContaining('zamanında yanıt vermedi')},
    })
  })
})
