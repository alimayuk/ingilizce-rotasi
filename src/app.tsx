import { language, languageName } from './language'
import { FrenchLessons, verbPractice, courseVerbs } from './french-lessons'
import { parseRoute } from './url-state'
import { Puzzles } from './puzzles'
import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, CircleAlert, LoaderCircle, LockKeyhole, LogIn } from 'lucide-react'
import { cloud } from './cloud'
import { ConversationPage, Lessons, LibraryPage, Mistakes, Review, sectionQuiz, Sections, SentencePage } from './catalog-pages'
import { Dashboard, NavigationCards } from './dashboard'
import { createQuiz, verbSections } from './learning'
import { StudyCatalog, useCatalog } from './study-catalog'
import { wordSectionDone } from './study-bank'
import { QuizView } from './quiz-view'
import { LibraryTabs } from './personal-library'
import { SettingsPage, Stats, UnavailableQuiz } from './settings-stats'
import { Brand, LanguageSelect, courses, Heading, nav, Navigation, progressNav, Topbar, type Page } from './ui'
import { useAccount, useStudy, useStudyTimer } from './use-study'
import type { Quiz } from './types'

const readPage = (): Page => {
  const hash = parseRoute(window.location.hash).page
  return Object.hasOwn(nav, hash) ? hash as Page : 'home'
}
function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [signup,setSignup] = useState(false)
  const [confirm,setConfirm] = useState('')
  const [notice,setNotice] = useState('')
  const login = async (event: FormEvent) => {
    event.preventDefault()
    if (!cloud || pending) return
    setNotice('')
    if(signup && password!==confirm){setError('Parolalar eşleşmiyor.');return}
    setPending(true); setError('')
    try {
      const credentials = {email:email.trim(),password}
      if(signup){
        const {data,error:failure}=await cloud.auth.signUp({...credentials,options:{emailRedirectTo:location.origin+location.pathname+location.search}})
        if(failure){
          setError(failure.status===429 ? 'Kayıt sınırına ulaşıldı. Bir süre sonra tekrar dene.'
            : failure.code==='signup_disabled' ? 'Yeni hesap kaydı şu anda kapalı.'
            : failure.code==='weak_password' ? 'Daha güçlü bir parola seç.'
            : 'Kayıt tamamlanamadı. E-posta adresini kontrol et veya giriş yap.')
        } else if(!data.session){
          setSignup(false); setConfirm(''); setPassword('')
          setNotice('Yeni hesap için e-postandaki doğrulama bağlantısını aç. Hesabın zaten varsa giriş yapabilirsin.')
        }
        return
      }
      const {error: failure} = await cloud.auth.signInWithPassword(credentials)
      if(failure?.code==='email_not_confirmed'){setError('Önce e-postandaki bağlantıyla hesabını doğrula.');return}
      if (failure) setError(navigator.onLine ? 'Giriş yapılamadı. E-posta adresini ve parolanı kontrol et.' : 'İlk giriş için internet bağlantısı gerekiyor.')
    } catch { setError('Bağlantı kurulamadı. Tekrar dene.') } finally { setPending(false) }
  }
  return <main className="auth"><div className="panel auth-panel"><Brand/><div className="auth-title"><LockKeyhole size={22}/><h1>{signup?'Hesap oluştur':'Çalışma alanına giriş'}</h1><p>Her dildeki ilerlemen kendi hesabında saklanır.</p><LanguageSelect/></div>
    {notice && <p role="status">{notice}</p>}<form onSubmit={login}><label>E-posta<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}/></label><label>Parola<input type="password" required minLength={signup?8:undefined} placeholder={signup?'En az 8 karakter':undefined} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e => setPassword(e.target.value)}/></label>
      {signup && <label>Parolayı tekrarla<input type="password" required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
      {error && <p className="alert" role="alert">{error}</p>}<button className="primary" disabled={pending}><LogIn size={18}/>{pending ? 'Lütfen bekle…' : signup?'Hesap oluştur':'Giriş yap'}</button>
      <button type="button" className="text-button" disabled={pending} onClick={()=>{setSignup(!signup);setConfirm('');setPassword('');setNotice('');setError('')}}>{signup?'Hesabım var, giriş yap':'Yeni hesap oluştur'}</button>
    </form>
  </div></main>
}
function Workspace({ account }: { account: string }) {
  const study = useStudy(account)
  const {bank,loading:catalogLoading} = useCatalog()
  const p = study.progress
  const [page, setPage] = useState(readPage)
  const [uiError,setUiError] = useState('')
  const [starting,setStarting] = useState(false)
  const go = (next: Page) => {
    if (readPage() !== next) window.location.hash = next
    setPage(next)
    window.scrollTo(0,0)
  }
  useEffect(() => {
    const change = () => { setPage(readPage()); window.scrollTo(0,0) }
    window.addEventListener('hashchange',change)
    return () => window.removeEventListener('hashchange',change)
  },[])
  useStudyTimer(study, ['quiz','words','verbs','grammar','tenses','sentences','conversation','library','review'].includes(page) && (page !== 'quiz' || Boolean(p.quiz && !p.quiz.done)))
  const start = async (quiz: Quiz, restart = false) => {
    if (starting) return
    if (!restart && p.quiz?.id === quiz.id && !p.quiz.done) {go('quiz'); return}
    setStarting(true)
    try { await study.record({type:'session',quiz}); go('quiz') } catch { setUiError('Çalışma başlatılamadı.') } finally { setStarting(false) }
  }
  const toggle = (id: string) => { void study.record({type:'favorite',wordId:id,value:!p.favorites.has(id)}).catch(() => {}) }
  const client = cloud
  const logout = client ? () => {
    void client.auth.signOut({scope:'local'}).then(({error}) => { if (error) setUiError('Oturum kapatılamadı.') }).catch(() => setUiError('Oturum kapatılamadı.'))
  } : undefined
  const quiz = p.quiz
  const [sectionType, sectionNumber] = quiz?.id.split('-') ?? []
  const number = Number(sectionNumber)
  const firstIncomplete = bank.sections.findIndex(section=>!wordSectionDone(section,p))
  const resumeWords = () => {
    if (quiz?.module === 'words' && !quiz.done) {go('quiz'); return}
    if (firstIncomplete < 0) go('words')
    else void start(sectionQuiz(false,firstIncomplete,bank,p))
  }
  const resume = () => {
    if (quiz && !quiz.done) go('quiz')
    else resumeWords()
  }
  const next = !quiz || !p.completed.has(quiz.id) ? undefined
    : quiz.module === 'words' && firstIncomplete >= 0 ? () => void start(sectionQuiz(false,firstIncomplete,bank,p))
      : language!=='en' && quiz.id.startsWith(language+'-conj-') && Number(quiz.id.slice(8))<6 ? ()=>void start(verbPractice(courseVerbs(bank.words),Number(quiz.id.slice(8))+1))
      : sectionType === 'vsec' && number < verbSections.length ? () => void start(sectionQuiz(true,number,bank,p)) : undefined
  const content = () => {
    if(language!=='en' && (page==='grammar'||page==='verbs'||page==='tenses'||page==='conversation'||page==='sentences'))
      return <FrenchLessons key={page} kind={page} start={start} completed={p.completed}/>
    switch(page) {
      case 'home': return <Dashboard progress={p} today={study.today} go={go} resume={resume}/>
      case 'words': case 'verbs': return <Sections key={page} verb={page==='verbs'} progress={p} start={start} resumeWords={resumeWords}/>
      case 'puzzles': return <Puzzles account={account} recordPuzzle={study.recordPuzzle}/>
      case 'courses': return <><Heading title="Dersler" description="Kelimelerini gramer, fiil ve cümle pratiğiyle kullan."/><NavigationCards items={courses} go={go}/></>
      case 'more': return <><Heading title="Diğer" description="Kütüphanene, ilerleme kayıtlarına ve ayarlarına ulaş."/><NavigationCards items={['puzzles','library',...progressNav]} go={go}/></>
      case 'grammar': case 'tenses': return <Lessons key={page} kind={page} progress={p} start={start}/>
      case 'sentences': return <SentencePage start={start}/>
      case 'conversation': return <ConversationPage start={start} progress={p}/>
      case 'library': return language!=='en' ? <LibraryPage progress={p} start={start} toggle={toggle} today={study.today}/> : <LibraryTabs><LibraryPage progress={p} start={start} toggle={toggle} today={study.today}/></LibraryTabs>
      case 'favorites': return <LibraryPage progress={p} start={start} toggle={toggle} favoritesOnly today={study.today}/>
      case 'review': return <Review progress={p} start={start}/>
      case 'mistakes': return <Mistakes progress={p} start={start} today={study.today}/>
      case 'stats': return <Stats study={study}/>
      case 'settings': return <SettingsPage study={study} logout={logout}/>
      case 'quiz': return quiz ? <QuizView key={quiz.id} quiz={quiz} settings={p.settings} record={study.record} exit={() => go(quiz.module)} favorites={p.favorites} toggleFavorite={toggle}
        retry={() => void start(createQuiz(quiz.id,quiz.module,quiz.title,quiz.questions,quiz.perfect),true)} next={next}/> : <UnavailableQuiz go={() => go('words')}/>
    }
  }
  return <div className={'workspace ' + (p.settings.motion ? '' : 'no-motion')}>
    <a className="skip" href="#content" onClick={e => {e.preventDefault();document.getElementById('content')?.focus()}}>İçeriğe geç</a>
    <Navigation page={page} go={go} due={p.due.length} logout={logout}/>
    <div className="workspace-main"><Topbar page={page} study={study} go={go}/><main id="content" tabIndex={-1} className="content">
      {(study.fault || uiError) && <div className="alert" role="alert"><CircleAlert size={18}/> {study.fault || uiError}{uiError && <button className="text-button" onClick={() => setUiError('')}>Kapat</button>}</div>}
      {(!study.ready || catalogLoading) && !study.fault ? <div className="loading" role="status"><LoaderCircle size={21}/> İlerleme yükleniyor…</div> : study.ready && content()}
    </main></div>
  </div>
}
export function App() {
  const account = useAccount()
  useEffect(()=>{document.title=languageName+' Rotası'},[])
  if (account === undefined) return <div className="auth"><div className="panel auth-panel"><Brand/><p className="loading"><BookOpen size={20}/> Oturum kontrol ediliyor…</p></div></div>
  if (account === null) return <Login/>
  return <StudyCatalog key={account} scope={account}><Workspace account={account}/></StudyCatalog>
}
