import { Listen } from './listen'
import { bulgarian, french, language } from './language'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, CircleCheck, RotateCcw, Star, X } from 'lucide-react'
import { grade, restartAttempt, type Progress } from './learning'
import type { EventData, Quiz } from './types'
import { Back, IconTile, ProgressBar } from './ui'
import { SentenceCredit } from './meaning-credit'
type Feedback = ReturnType<typeof grade> & { indexBefore: number }

export function QuizView({ quiz, settings, record, exit, retry, next, favorites, toggleFavorite }: {
  quiz: Quiz; settings: Progress['settings']; record: (event: EventData) => Promise<void>; exit: () => void; retry: () => void; next?: () => void
  favorites: Set<string>; toggleFavorite: (wordId: string) => void
}) {
  const [result, setResult] = useState<Feedback | null>(null)
  const [saving, setSaving] = useState(false)
  const [typed, setTyped] = useState('')
  const [selectedTokens, setSelectedTokens] = useState<number[]>([])
  const locked = useRef(false)
  const prompt = useRef<HTMLHeadingElement>(null)
  const clear = () => { setResult(null); setTyped(''); setSelectedTokens([]); locked.current = false }
  useEffect(() => {
    if (!result?.correct || !quiz.perfect) return
    const timer = window.setTimeout(clear, settings.delay)
    return () => window.clearTimeout(timer)
  }, [result, quiz.perfect, settings.delay])
  useEffect(() => { if (!result && quiz.index > 0) prompt.current?.focus({ preventScroll: true }) }, [quiz.index, result])
  const answer = async (value: string) => {
    if (locked.current || quiz.restartAfter !== undefined || !value.trim()) return
    locked.current = true
    setSaving(true)
    const event = grade(quiz, value)
    try {
      await record(event)
      if (event.quiz.restartAfter === undefined) setResult({ ...event, indexBefore: quiz.index })
    } catch { locked.current = false } finally { setSaving(false) }
  }
  const resetAttempt = async () => {
    if (saving || quiz.restartAfter === undefined) return
    setSaving(true)
    try { await record({type:'session',quiz:restartAttempt(quiz)}); clear(); prompt.current?.focus({preventScroll:true}) }
    catch { /* The workspace reports the save error. */ }
    finally { setSaving(false) }
  }
  if (quiz.done && !result) {
    const success = quiz.perfect || quiz.attemptCorrect / quiz.questions.length >= 0.7
    return <div className="quiz-width"><Back onClick={exit}>Çalışmaya dön</Back><section className="panel empty completion">
      <IconTile icon={success ? CircleCheck : RotateCcw} accent={success ? 'mint' : 'orange'} size={28}/>
      <h1>{success ? 'Bölüm tamamlandı!' : 'Test bitti'}</h1><p>{quiz.attemptCorrect} / {quiz.questions.length} doğru · {quiz.errors} hata</p>
      {quiz.module === 'words' && <p>Yeni kelimelerin ilk tekrarı yarın yapılacak.</p>}
      {!success && <p>Bu dersi tamamlamak için en az %70 başarı gerekiyor.</p>}
      <div className="actions">{next && <button className="primary" onClick={next}>Sıradaki bölüm</button>}<button className="secondary" onClick={() => { clear(); retry() }}><RotateCcw size={17}/> Tekrar çöz</button></div>
    </section></div>
  }
  const question = result?.question ?? quiz.questions[quiz.index]
  const waitingForRestart = quiz.restartAfter !== undefined
  const selected = quiz.restartAfter ?? result?.selected
  const favorited = question.wordId ? favorites.has(question.wordId) : false
  const index = result?.indexBefore ?? quiz.index
  const tokenAnswer = selectedTokens.map(i => question.tokens?.[i]).join(' ')
  const submit = (event: FormEvent) => { event.preventDefault(); void answer(question.tokens ? tokenAnswer : typed) }
  return <div className="quiz-width"><Back onClick={exit}>Çalışmaya dön</Back><section className="panel quiz-panel">
    <div className="quiz-meta"><strong>{quiz.title}</strong><span>Soru {index + 1} / {quiz.questions.length}</span><span className="error-count">{quiz.errors} hata</span></div>
    <ProgressBar value={100 * index / quiz.questions.length} label="Test ilerlemesi"/>
    <div className="question-heading"><p>{question.tokens ? 'CÜMLEYİ KUR' : question.input ? bulgarian && question.language==='tr' ? 'BULGARCA KARŞILIĞINI YAZ' : french && question.language!=='fr' ? 'FRANSIZCA KARŞILIĞINI YAZ' : 'BOŞLUĞU DOLDUR' : question.wordId ? 'TÜRKÇE ANLAMINI SEÇ' : 'DOĞRU CEVABI SEÇ'}</p><div className="question-title"><h1 lang={question.language} tabIndex={-1} ref={prompt}>{question.prompt}</h1>{question.wordId && <button className={'icon-button star ' + (favorited ? 'starred' : '')} type="button" aria-label="Kelimeyi favorilere ekle" aria-pressed={favorited} onClick={()=>toggleFavorite(question.wordId!)}><Star size={22} fill={favorited ? 'currentColor' : 'none'}/></button>}</div>{question.context && <p className="question-context" lang={question.wordId || question.language === 'en' ? language : undefined}>{question.context}</p>}</div>
    {(question.language==='fr'||question.language==='bg') && <Listen text={question.prompt}/>}<SentenceCredit credit={question.exampleCredit}/>
    {question.options && <div className="answer-list">{question.options.map((option, i) => {
      const state = selected === undefined ? '' : option === question.correct ? ' correct' : option === selected ? ' wrong' : ''
      return <button key={option} type="button" disabled={selected !== undefined || saving} className={'answer' + state} onClick={() => void answer(option)}>
        <span className="letter">{'ABCDE'[i]}</span><span>{option}</span>{state === ' correct' && <Check size={20}/>} {state === ' wrong' && <X size={20}/>}
      </button>
    })}</div>}
    {(question.input || question.tokens) && <form onSubmit={submit} className="answer-form">
      {language!=='en' && question.input && !result && <div className="actions">{[...(bulgarian?"абвгдежзийклмнопрстуфхцчшщъьюяѝ ,-":"éèêëàâîïôùûüçœ")].map(c=><button key={c} className="secondary" type="button" onClick={()=>setTyped(v=>v+c)}>{c===" "?"Boşluk":c}</button>)}{bulgarian && <button type="button" className="secondary" aria-label="Son harfi sil" onClick={()=>setTyped(v=>v.slice(0,-1))}>⌫</button>}</div>}
      {question.input && <input value={typed} onChange={e => setTyped(e.target.value)} placeholder={bulgarian?'Bulgarca cevabını yaz':french?'Fransızca cevabını yaz':'Cevabını yaz'} lang={language} aria-label="Cevabın" disabled={!!result || saving} autoComplete="off" spellCheck={false}/>}
      {question.tokens && <><div className="token-area selected-tokens" aria-label="Cümlen">{selectedTokens.map(i => <button key={i} type="button" className="token" disabled={!!result || saving} onClick={() => setSelectedTokens(selectedTokens.filter(x => x !== i))}>{question.tokens![i]}</button>)}
        {!selectedTokens.length && <span>Kelimelere dokunarak cümleyi oluştur.</span>}</div><div className="token-area">{question.tokens.map((token,i) => <button key={i} type="button" className="token" disabled={selectedTokens.includes(i) || saving || !!result} onClick={() => setSelectedTokens([...selectedTokens,i])}>{token}</button>)}</div></>}
      {!result && <button className="primary" disabled={saving || !(question.tokens ? selectedTokens.length === question.tokens.length : typed.trim())}>Cevabı kontrol et</button>}
    </form>}
    {result && <div className={'feedback ' + (result.correct ? 'correct' : 'wrong')} role="status"><strong>{result.correct ? 'Doğru cevap' : 'Doğru cevap · ' + question.correct}</strong>
      {!result.correct && !quiz.perfect && <p>Yanıtın · {result.selected}</p>}
      {!quiz.perfect && <p>{question.explanation}</p>}
      {!quiz.perfect && <button type="button" className="primary" onClick={clear}>{quiz.done ? 'Sonucu gör' : 'Sıradaki soru'}</button>}
    </div>}
    {waitingForRestart && <div className="feedback wrong"><div role="status"><strong>Doğru cevap · {question.correct}</strong>{settings.explain && <p>{question.explanation}</p>}</div>
      <button type="button" className="primary" disabled={saving} onClick={()=>void resetAttempt()}>İlk soruya dön</button>
    </div>}
  </section></div>
}
