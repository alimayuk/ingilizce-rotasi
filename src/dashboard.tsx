import { french, bulgarian } from './language'
import { BookOpen, CheckCircle2, CircleGauge, Flame, Layers3, Play, RotateCcw, Target, TrendingUp } from 'lucide-react'
import { useCatalog } from './study-catalog'
import { wordSectionDone } from './study-bank'
import { dayKey, levelNames, levels, shiftDay, target, type Progress } from './learning'
import { Heading, IconTile, ProgressBar, RowLink, courses, nav, type Icon, type Page } from './ui'

const details: Partial<Record<Page, [string, string]>> = {
  puzzles: ['İpuçlarıyla kelime bul.', 'orange'],
  verbs: ['V1, V2 ve V3 biçimlerini çalış.', 'purple'],
  grammar: ['Temel yapılardan ileri konulara ilerle.', 'mint'],
  tenses: ['12 yapı ve be going to.', 'orange'],
  sentences: ['Çeviri, sıralama ve boşluk doldurma.', 'blue'],
  conversation: ['18 günlük konuşma kategorisi.', 'pink'],
  library: ['Kelimeleri ara ve örnekleri incele.', 'purple'],
  mistakes: ['Yanlış cevaplarını incele ve yeniden çöz.', 'orange'],
  favorites: ['Kaydettiğin kelimelerle pratik yap.', 'pink'],
  stats: ['Çalışma süreni ve gelişimini takip et.', 'mint'],
  settings: ['Hedeflerini, hesabını ve yedeklerini yönet.', 'blue'],
}
if(bulgarian) {
  details.verbs=['Kişilere göre fiil çekimleri.', 'purple']
  details.grammar=['Kiril alfabesi, isimler ve sorular.', 'mint']
  details.tenses=['Şimdiki, geçmiş ve gelecek zaman.', 'orange']
  details.conversation=['Selamlaşma ve günlük ihtiyaçlar.', 'pink']
  details.sentences=['Bulgarca cümleleri sırala.', 'blue']
}
if(french) {
  details.verbs=['Çekim tablolarını incele ve 7 bölümde pratik yap.', 'purple']
  details.grammar=['167 konu ve alıştırma.', 'mint']
  details.tenses=['13 zaman ve kip dersi.', 'orange']
  details.conversation=['18 günlük konuşma kategorisi.', 'pink']
  details.sentences=['Fransızca cümleleri sırala.', 'blue']
}
export function NavigationCards({ items, go }: { items: Page[]; go: (page: Page) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">{items.map(id => <RowLink key={id} title={nav[id][0]} description={details[id]![0]} icon={nav[id][1]} accent={details[id]![1]} onClick={() => go(id)}/>)}</div>
}
export function Metric({ label, value, hint, icon, accent }: { label: string; value: string | number; hint: string; icon: Icon; accent: string }) {
  return <article className="panel metric"><IconTile icon={icon} accent={accent}/><p>{label}</p><strong>{value}</strong><small>{hint}</small></article>
}
export const percent = (numerator: number, denominator: number) => denominator ? (100 * numerator / denominator) : 0
export const pct = (value: number) => '%' + new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(value)
export const countPrefix = (set: Set<string>, prefix: string) => [...set].filter(id => id.startsWith(prefix)).length
export function Activity({ progress, days = 7, date = dayKey(), unit = 'seconds' }: { progress: Progress; days?: number; date?: string; unit?: 'seconds'|'learned' }) {
  const list = Array.from({length: days}, (_, i) => {
    const day = shiftDay(date, i + 1 - days)
    const label = new Intl.DateTimeFormat('tr-TR',{weekday:'short',timeZone:'UTC'}).format(new Date(day + 'T00:00:00Z'))
    return { day, label, value: progress.daily.get(day)?.[unit] ?? 0 }
  })
  const max = Math.max(unit === 'seconds' ? 60 : 1, ...list.map(item => item.value))
  const longDate = new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',timeZone:'UTC'})
  return <div className="activity" aria-label={unit === 'seconds' ? 'Günlere göre çalışma süresi' : 'Günlere göre yeni kelimeler'}>{list.map(({day,label,value}, i) => {
    const tooltip = longDate.format(new Date(day + 'T00:00:00Z')) + ' · ' + (unit === 'seconds' ? duration(value) : value + ' kelime')
    return <div className="activity-col" key={day} role="img" title={tooltip} aria-label={tooltip}><div className="activity-rail"><span className={day === date ? 'current' : ''} style={{height: (value ? Math.max(5, value / max * 100) : 0) + '%'}}/></div><small>{days <= 7 ? label : i % 5 === 0 || i === days - 1 ? day.slice(-2) : '\u00a0'}</small></div>
  })}</div>
}
export function duration(seconds: number) {
  const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds / 60) % 60
  return hours ? hours + ' sa ' + minutes + ' dk' : minutes ? minutes + ' dk' : seconds + ' sn'
}
export function Dashboard({ progress: p, today, go, resume }: { progress: Progress; today: string; go: (page: Page) => void; resume: () => void }) {
  const {bank:{sections:wordSections,words}} = useCatalog()
  const currentLevel = wordSections.find(section => !wordSectionDone(section,p))?.level ?? words.at(-1)!.level
  const accuracy = percent(p.right, p.right + p.wrong)
  const total = bulgarian || french ? words.length : Math.max(target,words.length)
  const progressPct = percent(p.started, total)
  return <>
    <Heading title="Kontrol Paneli" description="Çalışmanı ve günlük hedefini takip et." action={<span className="level-pill"><Layers3 size={16}/>{currentLevel} · {levelNames[levels.indexOf(currentLevel)]}</span>}/>
    <section className="hero">
      <div className="hero-copy"><div className="hero-label"><BookOpen size={16}/> KELİME ROTAN</div><h2>{p.quiz && !p.quiz.done ? 'Kaldığın yerden\ndevam et.' : bulgarian ? 'Bulgarcayı adım\nadım öğren.' : french ? 'Fransızcayı adım\nadım öğren.' : 'İngilizceyi adım\nadım öğren.'}</h2><p>{p.lastTitle ? 'Son çalışma · ' + p.lastTitle : 'Art arda 10 doğruyla yeni bölümü aç.'}</p><button className="primary hero-button" onClick={resume}><Play size={17} fill="currentColor"/>{p.quiz && !p.quiz.done ? 'Kaldığım Yerden Devam Et' : 'Kelime Çalışmaya Başla'}</button></div>
      <div className="hero-art" aria-hidden="true"><div className="dot-field"/><div className="orbit orbit-outer"/><div className="orbit orbit-middle"/><div className="orbit orbit-inner"/><span className="orbit-point p-one"/><span className="orbit-point p-two"/><span className="orbit-point p-three"/><div className="glyph glyph-one">A<span>a</span></div><div className="glyph glyph-two"><BookOpen size={26}/></div><div className="glyph glyph-three"><CheckCircle2 size={22}/></div></div>
      <div className="hero-progress"><div><span>Genel kelime ilerlemesi</span><strong>{p.started.toLocaleString('tr-TR')} / {total.toLocaleString('tr-TR')} · {pct(progressPct)}</strong></div><ProgressBar value={progressPct} label="Genel kelime hedefi"/></div>
    </section>
    <div className="metrics-grid">
      <Metric label="Öğrenilen kelime" value={p.learned} hint={p.today.mastered + ' kelime bugün öğrenildi'} icon={BookOpen} accent="purple"/>
      <Metric label="Tamamlanan kelime testi" value={p.wordCompletions.size} hint={p.started + ' kelime çalışıldı'} icon={Layers3} accent="blue"/>
      <Metric label="Başarı oranı" value={pct(accuracy)} hint={p.right + ' doğru · ' + p.wrong + ' yanlış'} icon={CircleGauge} accent="mint"/>
      <Metric label="Çalışma serisi" value={p.streak + ' gün'} hint={'En uzun seri ' + p.longest + ' gün'} icon={Flame} accent="orange"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel dash-panel"><span className="section-title"><IconTile icon={Target} accent="purple"/><span><h2>Günlük Hedef</h2><p>Bugünkü yeni kelimeler</p></span></span>
        <div className="goal-total"><strong>{p.today.learned}</strong><span> / {p.settings.goal} kelime</span><span className="goal-pct">{pct(Math.min(100,percent(p.today.learned,p.settings.goal)))}</span></div><ProgressBar value={percent(p.today.learned,p.settings.goal)} label="Günlük kelime hedefi"/>
        <button className="text-button sub-action" onClick={() => go('settings')}>Hedefi düzenle</button>
      </section>
      <section className="panel dash-panel"><span className="section-title"><IconTile icon={RotateCcw} accent="mint"/><span><h2>Bugünkü Tekrarlar</h2><p>Aralıklı tekrar listen</p></span></span>
        <div className="goal-total"><strong>{p.due.length}</strong><span> kelime</span></div><p className="muted">{p.due.length ? 'Süresi gelen kelimeleri şimdi gözden geçir.' : 'Şu anda tekrar bekleyen kelime yok.'}</p><button className="text-button sub-action mint-text" onClick={() => go('review')}>Tekrarları aç</button>
      </section>
      <section className="panel dash-panel activity-card"><span className="section-title"><IconTile icon={TrendingUp} accent="blue"/><span><h2>Haftalık Aktivite</h2><p>Son 7 günün çalışma süresi</p></span></span><Activity progress={p} date={today}/></section>
    </div>
    <section className="dashboard-courses"><div className="split-heading"><h2>Dersler</h2><button className="text-button" onClick={() => go('courses')}>Tüm dersler</button></div><NavigationCards items={courses} go={go}/></section>
  </>
}
