import { language, languageName } from './language'
import type { ComponentType, ReactNode } from 'react'
import { Puzzle, BookOpen, ChevronLeft, ChevronRight, GraduationCap, LayoutDashboard, Library, ListChecks, MessageCircle, RotateCcw, Settings2, Sigma, Sparkles, Star, Target, Type, ChartNoAxesColumnIncreasing, CircleAlert, MoreHorizontal, WifiOff, CloudCheck, HardDrive, CloudUpload, CloudOff, LogOut } from 'lucide-react'
import type { Study } from './use-study'
export type Icon = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>
export const nav = {
  puzzles: ['Bulmacalar', Puzzle], home: ['Kontrol Paneli', LayoutDashboard], words: ['Kelime Öğren', BookOpen], review: ['Aralıklı Tekrar', RotateCcw],
  courses: ['Dersler', GraduationCap], verbs: ['Fiiller', Type], grammar: ['Gramer', ListChecks], tenses: ['Zamanlar', Sigma],
  sentences: ['Cümle Kurma', Sparkles], conversation: ['Günlük Konuşma', MessageCircle], library: ['Kelime Kütüphanesi', Library],
  mistakes: ['Yanlışlarım', CircleAlert], favorites: ['Favoriler', Star], stats: ['İstatistikler', ChartNoAxesColumnIncreasing],
  settings: ['Ayarlar', Settings2], more: ['Diğer', MoreHorizontal], quiz: ['Çalışma', Target],
} satisfies Record<string, [string, Icon]>
export type Page = keyof typeof nav
export const mainNav: Page[] = ['home','words','review','courses','puzzles','library']
export const progressNav: Page[] = ['mistakes','favorites','stats','settings']
export const courses: Page[] = ['verbs','grammar','tenses','sentences','conversation']
export function ProgressBar({ value, label, accent = '' }: { value: number; label: string; accent?: string }) {
  return <div className={'progress-track ' + accent} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, Math.round(value)))}><span style={{width: Math.max(0, Math.min(100, value)) + '%'}} /></div>
}
export function IconTile({ icon: Icon, accent = 'purple', size = 19 }: { icon: Icon; accent?: string; size?: number }) {
  return <span className={'icon-tile ' + accent}><Icon size={size} strokeWidth={1.9} /></span>
}
export function Heading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}
export function Empty({ title, detail, icon = CircleAlert, action }: { title: string; detail?: string; icon?: Icon; action?: ReactNode }) {
  return <div className="panel empty"><IconTile icon={icon} size={23}/><h2>{title}</h2>{detail && <p>{detail}</p>}{action}</div>
}
export function Back({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className="text-button back" onClick={onClick}><ChevronLeft size={18} />{children}</button>
}
export function RowLink({ title, description, icon, accent, onClick }: { title: string; description: string; icon: Icon; accent: string; onClick: () => void }) {
  return <button type="button" className="panel row-link" onClick={onClick}><IconTile icon={icon} accent={accent} /><span><strong>{title}</strong><small>{description}</small></span><ChevronRight size={18} className="end-icon"/></button>
}
export function Brand() {
  return <span className="brand"><span className="brand-icon"><BookOpen size={22} strokeWidth={2.2}/><i /></span><span>{languageName} <strong>Rotası</strong></span></span>
}
export function Navigation({ page, go, due, logout }: { page: Page; go: (page: Page) => void; due: number; logout?: () => void }) {
  const selected = courses.includes(page) ? 'courses' : page
  const item = (key: Page, bottom = false) => {
    const [label, Icon] = nav[key]
    const active = selected === key || (key === 'more' && ['library','puzzles','more',...progressNav].includes(page))
    return <a key={key} href={'#' + key} onClick={event => { event.preventDefault(); go(key) }} className={(bottom ? 'mobile-link' : 'nav-link') + (active ? ' selected' : '')} aria-current={active ? 'page' : undefined}>
      <Icon size={bottom ? 21 : 19} strokeWidth={1.85}/><span>{bottom && key === 'home' ? 'Ana Sayfa' : bottom && key === 'words' ? 'Kelimeler' : bottom && key === 'review' ? 'Tekrar' : label}</span>
      {key === 'review' && due > 0 && !bottom && <small>{due}</small>}
    </a>
  }
  return <><aside className="sidebar"><a className="brand-link" href="#home" onClick={event => { event.preventDefault(); go('home') }}><Brand/></a><nav aria-label="Ana menü"><p>ÖĞRENME</p>{mainNav.map(key => item(key))}<p>İLERLEME</p>{progressNav.map(key => item(key))}</nav>
    <div className="side-footer"><span className="avatar">{languageName[0]}R</span><div><strong>Kişisel çalışma</strong><small>{languageName} çalışma alanı</small></div>{logout && <button className="icon-button" type="button" onClick={logout} aria-label="Çıkış yap"><LogOut size={18}/></button>}</div>
  </aside><nav aria-label="Mobil ana menü" className="bottom-nav">{(['home','words','review','courses','more'] as const).map(key => item(key, true))}</nav></>
}
const statusData = {
  local: ['Bu cihazda', HardDrive], offline: ['Çevrimdışı', WifiOff], syncing: ['Eşitleniyor', CloudUpload],
  synced: ['Eşitlendi', CloudCheck], error: ['Eşitleme bekliyor', CloudOff],
} as const
export function Topbar({ page, study, go }: { page: Page; study: Study; go: (page: Page) => void }) {
  const [status, StatusIcon] = statusData[study.status]
  const date = new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',timeZone:'Europe/Istanbul'}).format()
  return <header className="topbar"><div className="breadcrumbs"><button onClick={() => go('home')}>Çalışma Alanım</button><ChevronRight size={14}/><span>{nav[page][0]}</span></div>
    <div className="mobile-brand"><Brand /></div><div className="header-right"><LanguageSelect/><span className="header-date">{date}</span><button className={'status-pill ' + study.status} onClick={() => study.status === 'local' ? go('settings') : void study.sync()} title={study.status === 'local' ? 'Senkronizasyon ayarları' : 'Eşitlemeyi dene'}><StatusIcon size={15}/>{status}</button></div></header>
}


export function LanguageSelect(){
  return <select className="language-select" aria-label="Öğrenme dili" value={language} onChange={e=>window.location.assign(e.target.value==='en'?'/#home':'/?lang='+e.target.value+'#home')}><option value="en">İngilizce</option><option value="fr">Fransızca</option><option value="bg">Bulgarca</option></select>
}
