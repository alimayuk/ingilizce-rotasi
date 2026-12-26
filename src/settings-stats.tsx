import { french, language, languageName } from './language'
import { lessons } from './french-lessons'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Activity as ActivityIcon, BookOpen, ChartNoAxesColumnIncreasing, Cloud, Download, Flame, LogOut, Target, Trash2, Upload } from 'lucide-react'
import { cloud, cloudConfigIncomplete } from './cloud'
import { Activity, countPrefix, duration, Metric, pct, percent } from './dashboard'
import { grammar, tenses } from './content'
import { moduleNames, levels, levelNames, shiftDay, verbSections } from './learning'
import { useCatalog } from './study-catalog'
import { readBackup } from './persistence'
import type { Settings } from './types'
import { Empty, Heading, IconTile, ProgressBar } from './ui'
import type { Study } from './use-study'
export function Stats({ study }: { study: Study }) {
  const [period,setPeriod] = useState(7)
  const {bank:{words,wordById}} = useCatalog()
  const p = study.progress
  const between = (days: number) => [...p.daily].reduce((sum,[day, entry]) => day >= shiftDay(study.today, 1-days) && day <= study.today ? sum + entry.seconds : sum, 0)
  const wordMistakes = [...p.byWord].filter(([,value]) => value.wrong > 0).sort((a,b) => b[1].wrong - a[1].wrong)
  const current = percent(p.right,p.right+p.wrong)
  return <><Heading title="İstatistikler" description="Çalışma süreni, doğruluk oranını ve kalıcı öğrenme ilerlemeni incele."/>
    <div className="metrics-grid">
      <Metric label="Çalışılan kelime" value={p.byWord.size} hint={p.started + ' kelime tekrar planında'} icon={BookOpen} accent="purple"/>
      <Metric label="Öğrenilen kelime" value={p.learned} hint={p.wordCompletions.size + ' kelime testi tamamlandı'} icon={Target} accent="mint"/>
      <Metric label="Çözülen soru" value={p.right+p.wrong} hint={p.right + ' doğru · ' + p.wrong + ' yanlış'} icon={ActivityIcon} accent="blue"/>
      <Metric label="Başarı oranı" value={pct(current)} hint={p.streak + ' gün seri · En uzun ' + p.longest + ' gün'} icon={Flame} accent="orange"/>
    </div>
    <section className="panel padded lesson"><div className="split-heading"><h2>Çalışma aktivitesi</h2><select aria-label="Grafik dönemi" value={period} onChange={e => setPeriod(Number(e.target.value))}><option value={1}>Bugün</option><option value={7}>Son 7 gün</option><option value={30}>Son 30 gün</option></select></div><div className="time-totals"><span>Bugün <strong>{duration(between(1))}</strong></span><span>Son 7 gün <strong>{duration(between(7))}</strong></span><span>Son 30 gün <strong>{duration(between(30))}</strong></span></div>
      <div className="time-totals"><span>Kelime bölümlerinde başarı <strong>{pct(percent(p.learning.right,p.learning.right+p.learning.wrong))}</strong></span><span>Tekrarlarda başarı <strong>{pct(percent(p.review.right,p.review.right+p.review.wrong))}</strong></span></div>
      <h3>Çalışma süresi</h3><Activity progress={p} days={period} date={study.today}/><h3>Tekrar planına eklenen kelimeler</h3><Activity progress={p} days={period} date={study.today} unit="learned"/>
    </section>
    <div className="grid gap-4 lg:grid-cols-2 stats-grid">
      <section className="panel padded lesson"><h2>Seviye ilerlemesi</h2>{levels.map((level,i) => {
        const group = words.filter(w => w.level === level)
        if (!group.length) return null
        const known = group.filter(w => (p.byWord.get(w.id)?.stage ?? 0) >= 7).length
        const introduced = group.filter(w => p.byWord.get(w.id)?.introduced).length
        return <div className="stat-line" key={level}><div><strong>{level} · {levelNames[i]}</strong><span>{known} öğrenildi · {introduced} / {group.length} çalışıldı</span></div><ProgressBar value={percent(known,group.length)} label={level + ' kalıcı öğrenme'}/></div>
      })}</section>
      <section className="panel padded lesson"><h2>Ders ilerlemesi</h2>{language!=='en' ? <>{french && <p>Fiil bölümleri · {countPrefix(p.completed,'fr-conj-')} / 7</p>}{(['grammar','verbs','tenses','sentences','conversation'] as const).map(kind=><details className="topic-details" key={kind}><summary>{moduleNames[kind]} · {lessons.filter(l=>l.kind===kind && p.completed.has(l.id)).length} / {lessons.filter(l=>l.kind===kind).length}</summary><ul>{lessons.filter(l=>l.kind===kind).map(item=><li className="stat-line" key={item.id}>{item.title} · {p.completed.has(item.id)?'Tamamlandı':'Bekliyor'}</li>)}</ul></details>)}</> : <>{[['Fiil bölümü', countPrefix(p.completed,'vsec-'),verbSections.length], ['Gramer konusu',countPrefix(p.completed,'g-'),grammar.length], ['Zaman ve görünüş',countPrefix(p.completed,'t-'),tenses.length]].map(([label,done,total]) => <div className="stat-line" key={label}><div><strong>{label}</strong><span>{done} / {total}</span></div><ProgressBar value={percent(Number(done),Number(total))} label={String(label)}/></div>)}
      <details className="topic-details"><summary>Konu bazında gramer ilerlemesi</summary><ul>{grammar.map(lesson => <li key={lesson.id}>{lesson.title}<span>{p.completed.has(lesson.id) ? 'Tamamlandı' : 'Bekliyor'}</span></li>)}</ul></details></>}</section>
    </div>
    <section className="panel padded lesson"><h2>En çok zorlanılan kelimeler</h2>{wordMistakes.length ? <ul className="ranking">{wordMistakes.slice(0,8).map(([id,data]) => <li key={id}><strong lang={language}>{wordById.get(id)?.en ?? id}</strong><span>{data.wrong} yanlış · {data.correct} doğru</span></li>)}</ul> : <p>Yanlış cevaplanan kelimeler burada sıralanır.</p>}</section>
  </>
}
export function SettingsPage({ study, logout }: { study: Study; logout?: () => void }) {
  const [email,setEmail]=useState('')
  useEffect(()=>{void cloud?.auth.getSession().then(({data})=>setEmail(data.session?.user.email ?? ''))},[])
  const settings = study.progress.settings
  const [goal,setGoal] = useState(String(settings.goal))
  const [delay,setDelay] = useState(String(settings.delay))
  const [note,setNote] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  useEffect(() => setGoal(String(settings.goal)),[settings.goal])
  useEffect(() => setDelay(String(settings.delay)),[settings.delay])
  const save = (patch: Partial<Settings>) => study.record({type:'settings',patch})
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    try { await save({goal:Number(goal),delay:Number(delay)}); setNote('Ayarlar kaydedildi.') } catch { setNote('Ayarlar kaydedilemedi.') }
  }
  const exportData = () => {
    const lastReset = study.events.reduce((last,item,i) => item.type === 'reset' ? i : last, -1)
    const payload = { version:1, exportedAt:new Date().toISOString(), events:study.events.slice(lastReset+1) }
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
    const a = document.createElement('a')
    a.href = url; a.download = (language==='bg'?'bulgarca-rotasi-':french?'fransizca-rotasi-':'ingilizce-rotasi-') + study.today + '.json'; a.click()
    window.setTimeout(() => URL.revokeObjectURL(url),1000)
    setNote('Yedek dosyası hazırlandı.')
  }
  const importFile = async (file?: File) => {
    if (!file) return
    try { const records = readBackup(await file.text()); await study.importEvents(records); setNote(records.length ? 'Yedek ilerleme kayıtları birleştirildi.' : 'Yedekte ilerleme kaydı yok.') }
    catch (error) { setNote(error instanceof SyntaxError ? 'Dosya geçerli JSON içermiyor.' : error instanceof Error ? error.message : 'Yedek alınamadı.') }
    if (fileInput.current) fileInput.current.value = ''
  }
  const reset = async () => {
    try { await study.record({type:'reset'}); dialog.current?.close(); setNote('İlerleme ve çalışma ayarları sıfırlandı.') } catch { setNote('İlerleme sıfırlanamadı.'); dialog.current?.close() }
  }
  return <><Heading title="Ayarlar" description="Çalışma hedefini, test davranışını ve ilerleme kayıtlarını yönet."/>
    <form className="panel padded lesson settings" onSubmit={submit}><h2>Çalışma tercihleri</h2>
      <label>Günlük kelime hedefi<input type="number" value={goal} onChange={e => setGoal(e.target.value)} min={1} max={4000} required/></label>
      <div className="actions goals">{[10,20,30,40,50].map(num => <button type="button" className={String(num)===goal ? 'primary' : 'secondary'} key={num} onClick={() => setGoal(String(num))}>{num}</button>)}</div>
      <label>Doğru cevaptan sonra geçiş (ms)<input type="number" value={delay} onChange={e => setDelay(e.target.value)} min={150} max={3000} required/></label>
      <label className="switch"><input type="checkbox" checked={settings.explain} onChange={e => void save({explain:e.target.checked}).catch(() => {})}/> Kelime ve fiil testlerinde yanlış cevap açıklaması</label>
      <label className="switch"><input type="checkbox" checked={settings.motion} onChange={e => void save({motion:e.target.checked}).catch(() => {})}/> Geçiş animasyonları</label>
      <button className="primary">Tercihleri kaydet</button>
    </form>
    <section className="panel padded lesson"><span className="section-title"><IconTile icon={Cloud} accent="blue"/><h2>Hesap ve senkronizasyon</h2></span>{email && <p>{email}</p>}
      <p>{cloud ? 'Bu hesapla diğer cihazlarında giriş yapabilirsin. Çevrimdışı kayıtlar bağlantı geri geldiğinde gönderilir.' : cloudConfigIncomplete ? 'Supabase yapılandırması eksik. İlerleme bu tarayıcıda tutuluyor.' : 'İlerleme bu tarayıcıda tutuluyor. Cihazlar arası eşitleme için README’deki Supabase bağlantısını tamamla.'}</p>
      {logout && <button className="secondary" onClick={logout}><LogOut size={17}/> Çıkış yap</button>}
    </section>
    <section className="panel padded lesson"><h2>İlerleme verileri</h2><p>JSON yedeğini dışa aktarabilir veya mevcut kayıtlarınla birleştirebilirsin.</p><div className="actions">
      <button className="secondary" onClick={exportData}><Download size={17}/> JSON dışa aktar</button>
      <button className="secondary" onClick={() => fileInput.current?.click()}><Upload size={17}/> JSON içe aktar</button>
      <input hidden type="file" accept=".json,application/json" ref={fileInput} onChange={e => void importFile(e.target.files?.[0])}/>
      <button className="danger" onClick={() => dialog.current?.showModal()}><Trash2 size={17}/> İlerlemeyi sıfırla</button></div>
    </section>
    <a className="text-button" href="/icerik-kaynaklari.txt" target="_blank" rel="noreferrer">İçerik kaynakları ve lisans</a>
    {note && <div role="status" className="inline-note">{note}</div>}
    <dialog ref={dialog} className="panel reset-dialog" aria-labelledby="reset-title"><h2 id="reset-title">İlerlemeyi sıfırla?</h2><p>{languageName} çalışma sonuçların, favorilerin ve ayarların sıfırlanacak. Bu değişiklik hesabına da eşitlenir.</p><div className="actions"><button className="secondary" autoFocus onClick={() => dialog.current?.close()}>Vazgeç</button><button className="danger" onClick={() => void reset()}>Sıfırla</button></div></dialog>
  </>
}
export function UnavailableQuiz({ go }: { go: () => void }) {
  return <Empty title="Açık çalışma yok" detail="Bir kelime bölümü veya ders seçerek başlayabilirsin." icon={ChartNoAxesColumnIncreasing} action={<button className="primary" onClick={go}>Kelime öğren</button>}/>
}
