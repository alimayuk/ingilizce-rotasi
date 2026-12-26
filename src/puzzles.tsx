import { french, language, languageName } from './language'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useCatalog } from './study-catalog'
import { levels } from './learning'
import { gridLetters, cellKey, entryCells, makeCrossword } from './crossword'
import { puzzleResults } from './puzzle-results'
import type { Study } from './use-study'
import { Heading, Empty } from './ui'
import { usePageBounds, useUrlPage, useUrlString } from './url-state'
import './puzzles.css'

type RecordPuzzle = Study['recordPuzzle']
export function Puzzles({account,recordPuzzle}: {account:string;recordPuzzle:RecordPuzzle}) {
  const {bank:{words}} = useCatalog()
  const [requestedLevel,setLevel] = useUrlString('level','A1')
  const level = levels.includes(requestedLevel as typeof levels[number]) ? requestedLevel : 'A1'
  const [page,setPage] = useUrlPage()
  const current = Math.min(page,29)
  usePageBounds(page,current)
  const puzzle = useMemo(()=>{
    if(language!=='en' && (level==='A1'||level==='A2')){
      const original=makeCrossword(words.filter(w=>w.level===level).slice(0,level==='A1'?80:french?20:40),level,current+1)
      const key='crossword-v1:'+account+':'+level+':'+current+':'+original.entries.map(e=>e.word.id+':'+e.row+':'+e.col+':'+e.down).join('|')
      try {if(localStorage.getItem(key+':attempt') || localStorage.getItem(key)) return original} catch { /* Storage may be disabled. */ }
    }
    return makeCrossword(words,level,current+1)
  },[words,level,current,account])
  const signature = puzzle.entries.map(entry=>`${entry.word.id}:${entry.row}:${entry.col}:${entry.down}`).join('|')
  return <>
    <Heading title="Bulmacalar" description={`Türkçe ipuçlarını oku. Ok yönünde ilerleyerek ${languageName} kelimeyi yaz.`}/>
    <div className="panel filters puzzle-filters mb-4"><label>Seviye <select aria-label="Bulmaca seviyesi" value={level} onChange={e=>setLevel(e.target.value)}>{levels.filter(value=>language==='en' || words.some(w=>w.level===value)).map(value=><option key={value}>{value}</option>)}</select></label><span>Ok yönlü bulmaca · {puzzle.entries.length} kelime</span></div>
    {puzzle.entries.length<2 ? <Empty title="Bu seviyede bulmaca için yeterli kelime yok" detail={language!=='en'?"Başka bir seviye seç.":"Başka bir seviye seç veya kütüphaneden Oxford kelime listeni içe aktar."}/> : <Crossword key={`${account}:${level}:${current}:${signature}`} puzzle={puzzle} storageKey={`crossword-v1:${account}:${level}:${current}:${signature}`} recordPuzzle={recordPuzzle}/>}
    <div className="pagination"><button className="secondary" disabled={!current} onClick={()=>setPage(current-1)}>Önceki bulmaca</button><span>Bulmaca {current+1} / 30</span><button className="secondary" disabled={current===29} onClick={()=>setPage(current+1)}>Sonraki bulmaca</button></div>
    <p className="puzzle-note">Cevapların bu tarayıcıda saklanır. Kontrol ettiğinde boş ve yanlış kelimeler Yanlışlarım listene kaydedilir; hesabın bağlıysa eşitlenir.</p>
  </>
}
type Answers = Record<string,string>
type Attempt = {answers:Answers;id:string;checked:boolean}
function loadAttempt(key:string): Attempt {
  const empty = {answers:{},id:crypto.randomUUID(),checked:false}
  try {
    const raw=localStorage.getItem(key+':attempt')
    const value=JSON.parse(raw ?? localStorage.getItem(key) ?? '{}')
    const answers:unknown=raw ? value?.answers : value
    if (!answers || typeof answers!=='object' || Array.isArray(answers)) return empty
    return {answers:Object.fromEntries(Object.entries(answers).filter(([key,value])=>/^\d+,\d+$/.test(key) && typeof value==='string' && /^[A-ZА-Я]$/.test(value))),
      id:raw && typeof value.id==='string' && /^[0-9a-f-]{36}$/i.test(value.id) ? value.id : empty.id,checked:!!raw && value.checked===true}
  } catch {return empty}
}
function Crossword({puzzle,storageKey,recordPuzzle}:{puzzle:ReturnType<typeof makeCrossword>;storageKey:string;recordPuzzle:RecordPuzzle}) {
  const [attempt,setAttempt] = useState<Attempt>(()=>loadAttempt(storageKey))
  const {answers,checked}=attempt
  const [active,setActive] = useState(0)
  const [saveError,setSaveError] = useState(false)
  const [saveStatus,setSaveStatus] = useState<'pending'|'saved'|'error'>('pending')
  const [retry,setRetry] = useState(0)
  const [resetPrompt,setResetPrompt] = useState(false)
  const inputs = useRef(new Map<string,HTMLInputElement>())
  const entry = puzzle.entries[active]
  const selected = entryCells(entry)
  const selectedKeys = new Set(selected.map(cell=>cellKey(cell.row,cell.col)))
  const results=useMemo(()=>puzzleResults(puzzle.entries,answers),[puzzle,answers])
  const missed=results.filter(result=>!result.correct).length
  const filled = [...puzzle.cells.keys()].filter(key=>answers[key]).length
  const clues=useMemo(()=>{
    const map=new Map<string,number[]>()
    puzzle.entries.forEach((entry,index)=>{
      const key=cellKey(entry.row-(entry.down?1:0),entry.col-(entry.down?0:1))
      map.set(key,[...(map.get(key) ?? []),index])
    })
    return map
  },[puzzle])
  // Extra top/left margin holds clues without moving the saved answer coordinates.
  const top=puzzle.entries.some(entry=>entry.down && entry.row===0) ? -1 : 0
  const left=puzzle.entries.some(entry=>!entry.down && entry.col===0) ? -1 : 0
  const rows=puzzle.rows-top,cols=puzzle.cols-left
  useEffect(()=>{
    try {localStorage.setItem(storageKey+':attempt',JSON.stringify(attempt));setSaveError(false)} catch {setSaveError(true)}
  },[attempt,storageKey])
  useEffect(()=>{
    if(!checked) return
    let alive=true
    setSaveStatus('pending')
    void recordPuzzle(attempt.id,results).then(()=>{if(alive)setSaveStatus('saved')}).catch(()=>{if(alive)setSaveStatus('error')})
    return ()=>{alive=false}
  },[checked,attempt.id,results,recordPuzzle,retry])
  const focus = (key:string) => inputs.current.get(key)?.focus()
  const choose = (index:number) => {
    const cells = entryCells(puzzle.entries[index])
    const first = cells.find(cell=>!answers[cellKey(cell.row,cell.col)]) ?? cells[0]
    focus(cellKey(first.row,first.col))
    setActive(index)
  }
  return <>
    {saveError && <p className="alert" role="alert">Tarayıcı bulmacayı saklayamadı. Bu sayfadaki cevaplarını kapatmadan önce kontrol et.</p>}
    <section className="panel padded crossword-paper" aria-label="Ok yönlü bulmaca">
      <div className="crossword-masthead"><span>{languageName.toLocaleUpperCase('tr')} ROTASI · KELİME MOLASI</span><strong>Bir ipucu, bir kelime.</strong><small>OKLARI TAKİP ET · KARELERİ TAMAMLA</small></div>
      <div className="active-clue"><span className="clue-direction">{entry.down?'↓':'→'}</span><div><strong>{entry.word.tr}</strong><small>{entry.answer.length} harf · {entry.down?'Yukarıdan aşağıya':'Soldan sağa'}{checked && <> · <b lang={language}>{entry.answer}</b></>}</small></div><span className="puzzle-count">{checked ? `${results.length-missed} / ${results.length} kelime` : `${filled} / ${puzzle.cells.size} harf`}</span></div>
      <p className="puzzle-scroll-hint">{french && 'Karelere aksansız yazabilirsin. '}İpucu karesine dokunarak kelimeyi seç. Geniş bulmacayı sağa–sola kaydırabilirsin.</p>
      <div className="crossword-scroll" tabIndex={0} aria-label="Bulmaca ızgarası, yatay kaydırılabilir"><div className="crossword-grid" style={{gridTemplateColumns:`repeat(${cols}, minmax(0, 1fr))`,minWidth:cols*54,maxWidth:cols*64}}>
        {Array.from({length:rows*cols},(_,index)=>{
          const row=Math.floor(index/cols)+top,col=index%cols+left,key=cellKey(row,col),cell=puzzle.cells.get(key)
          const hints=clues.get(key)
          if(hints) return <div className="crossword-clue-cell" key={key}>{hints.map(index=>{
            const item=puzzle.entries[index]
            return <button key={index} className={'clue-button'+(active===index?' selected':'')} onClick={()=>choose(index)} aria-pressed={active===index} aria-label={`${item.word.tr}, ${item.down?'aşağı':'sağa'}, ${item.answer.length} harf`} title={item.word.tr}><span>{item.word.tr}</span><b className={'clue-arrow '+(item.down?'down':'right')} aria-hidden="true">{item.down?'▼':'▶'}</b></button>
          })}</div>
          if(!cell) return <div className="crossword-block" key={key} aria-hidden="true"/>
          const revealed=checked && answers[key]!==cell.letter
          return <div key={key} className={'crossword-cell'+(selectedKeys.has(key)?' active':'')+(checked?(revealed?' revealed':' solved'):'')}>
            <input ref={element=>{if(element) inputs.current.set(key,element);else inputs.current.delete(key)}} aria-label={`Satır ${row+1}, sütun ${col+1}${revealed?', cevap gösterildi':''}`} readOnly={checked} value={checked ? cell.letter : answers[key] ?? ''} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              onFocus={()=>{if(!selectedKeys.has(key)) setActive(puzzle.entries.findIndex(item=>entryCells(item).some(cell=>cellKey(cell.row,cell.col)===key)))}}
              onChange={event=>{
                if(checked)return
                const value=gridLetters(event.target.value).replace(/[^A-ZА-Я]/g,'').slice(-1)
                setAttempt(previous=>({...previous,answers:{...previous.answers,[key]:value}}))
                if(value){const index=selected.findIndex(cell=>cellKey(cell.row,cell.col)===key);const next=selected[index+1];if(next)focus(cellKey(next.row,next.col))}
              }}
              onKeyDown={event=>{
                const delta:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}
                if(delta[event.key]){event.preventDefault();const [dr,dc]=delta[event.key];focus(cellKey(row+dr,col+dc))}
                if(!checked && event.key==='Backspace' && !answers[key]){event.preventDefault();const index=selected.findIndex(cell=>cellKey(cell.row,cell.col)===key);const previous=selected[index-1];if(previous)focus(cellKey(previous.row,previous.col))}
              }}/>
          </div>
        })}
      </div></div>
      <div className="puzzle-controls"><div><button className="primary" disabled={checked} onClick={()=>setAttempt(previous=>({...previous,checked:true}))}>{checked?'Cevaplar gösteriliyor':'Cevapları kontrol et'}</button><button className="secondary" disabled={checked && saveStatus!=='saved'} onClick={()=>setResetPrompt(true)}>{checked?'Yeniden çöz':'Temizle'}</button></div><small>Kontrol ettiğinde tüm cevaplar açılır.<br/>Boş ve yanlış kelimeler Yanlışlarım’a eklenir.</small></div>
      {resetPrompt && <div className="puzzle-reset">Yeni bir deneme başlatılsın mı? Önceki yanlış kayıtların korunur.<button className="secondary" onClick={()=>{setAttempt({answers:{},id:crypto.randomUUID(),checked:false});setResetPrompt(false)}}>Evet, yeniden başla</button><button className="text-button" onClick={()=>setResetPrompt(false)}>Vazgeç</button></div>}
      {checked && <div className="puzzle-results">
        <h2>{missed ? `${results.length-missed} doğru · ${missed} bulunamayan kelime` : 'Tebrikler! Tüm kelimeleri buldun.'}</h2>
        <p role="status" className="puzzle-feedback">{saveStatus==='pending'?'Sonuçların kaydediliyor…':saveStatus==='error'?'Yanlışların kaydedilemedi. Yeniden dene.':missed?`${missed} kelime Yanlışlarım listene kaydedildi.`:'Bulmaca tamamlandı.'}</p>
        {saveStatus==='error' && <button className="secondary" onClick={()=>setRetry(value=>value+1)}>Kaydetmeyi yeniden dene</button>}
        <p className="result-legend">Yeşil: senin bulduğun harfler · Turuncu: gösterilen cevaplar</p>
        <div className="puzzle-answer-list">{results.map(({entry,correct,selected})=><div key={entry.word.id} className={correct?'answer-correct':'answer-missed'}><span>{correct?'✓':'↗'}</span><div><strong lang={language}>{entry.word.en.toUpperCase()}</strong><span>{entry.word.tr}</span>{!correct && <small>{/^_+$/.test(selected)?'Boş bıraktın':`Senin cevabın: ${selected}`}</small>}</div><small>{correct?'Doğru':'Bulunamadı'}</small></div>)}</div>
        <a className="puzzle-mistakes-link" href="#mistakes">Yanlışlarımı çalış →</a>
      </div>}
    </section>
  </>
}
