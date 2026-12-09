import { useEffect, useMemo, useRef, useState } from 'react'
import { useCatalog } from './study-catalog'
import { levels } from './learning'
import { cellKey, entryCells, makeCrossword } from './crossword'
import { Heading, Empty } from './ui'
import { usePageBounds, useUrlPage, useUrlString } from './url-state'
import './puzzles.css'

export function Puzzles({account}: {account:string}) {
  const {bank:{words}} = useCatalog()
  const [requestedLevel,setLevel] = useUrlString('level','A1')
  const level = levels.includes(requestedLevel as typeof levels[number]) ? requestedLevel : 'A1'
  const [page,setPage] = useUrlPage()
  const current = Math.min(page,29)
  usePageBounds(page,current)
  const puzzle = useMemo(()=>makeCrossword(words,level,current+1),[words,level,current])
  const signature = puzzle.entries.map(entry=>`${entry.word.id}:${entry.row}:${entry.col}:${entry.down}`).join('|')
  return <>
    <Heading title="Bulmacalar" description="Türkçe ipucunu oku, İngilizce cevabı karelere yaz. Kesişen harflerden yardım al."/>
    <div className="panel filters puzzle-filters mb-4"><label>Seviye <select aria-label="Bulmaca seviyesi" value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(value=><option key={value}>{value}</option>)}</select></label><span>Klasik kare bulmaca · {puzzle.entries.length} kelime</span></div>
    {puzzle.entries.length<2 ? <Empty title="Bu seviyede bulmaca için yeterli kelime yok" detail="Başka bir seviye seç veya kütüphaneden Oxford kelime listeni içe aktar."/> : <Crossword key={`${account}:${level}:${current}:${signature}`} puzzle={puzzle} storageKey={`crossword-v1:${account}:${level}:${current}:${signature}`}/>}
    <div className="pagination"><button className="secondary" disabled={!current} onClick={()=>setPage(current-1)}>Önceki bulmaca</button><span>Bulmaca {current+1} / 30</span><button className="secondary" disabled={current===29} onClick={()=>setPage(current+1)}>Sonraki bulmaca</button></div>
    <p className="puzzle-note">Bulmaca cevapların bu tarayıcıda otomatik saklanır. Bulmaca çözmek, derslerdeki kelime ilerlemeni değiştirmez.</p>
  </>
}
type Answers = Record<string,string>
function loadAnswers(key:string): Answers {
  try {
    const value:unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([key,value])=>/^\d+,\d+$/.test(key) && typeof value==='string' && /^[A-Z]$/.test(value)))
  } catch {return {}}
}
function Crossword({puzzle,storageKey}:{puzzle:ReturnType<typeof makeCrossword>;storageKey:string}) {
  const [answers,setAnswers] = useState<Answers>(()=>loadAnswers(storageKey))
  const [active,setActive] = useState(0)
  const [checked,setChecked] = useState(false)
  const [saveError,setSaveError] = useState(false)
  const [resetPrompt,setResetPrompt] = useState(false)
  const inputs = useRef(new Map<string,HTMLInputElement>())
  const entry = puzzle.entries[active]
  const selected = entryCells(entry)
  const selectedKeys = new Set(selected.map(cell=>cellKey(cell.row,cell.col)))
  const filled = [...puzzle.cells.keys()].filter(key=>answers[key]).length
  const correct = [...puzzle.cells].filter(([key,cell])=>answers[key]===cell.letter).length
  const done = correct===puzzle.cells.size
  useEffect(()=>{
    try {localStorage.setItem(storageKey,JSON.stringify(answers));setSaveError(false)} catch {setSaveError(true)}
  },[answers,storageKey])
  const focus = (key:string) => inputs.current.get(key)?.focus()
  const choose = (index:number) => {
    const cells = entryCells(puzzle.entries[index])
    const first = cells.find(cell=>!answers[cellKey(cell.row,cell.col)]) ?? cells[0]
    focus(cellKey(first.row,first.col))
    setActive(index)
  }
  return <>
    {saveError && <p className="alert" role="alert">Tarayıcı cevaplarını kaydedemedi. Sayfayı kapatırsan bu bulmacadaki cevapların kaybolabilir.</p>}
    <div className="crossword-layout">
      <section className="panel padded crossword-paper" aria-label="Kare bulmaca">
        <div className="crossword-masthead"><strong>İNGİLİZCE ROTASI</strong><span>KELİME MOLASI</span></div>
        <p className="active-clue"><strong>{entry.number} {entry.down?'↓':'→'}</strong> {entry.word.tr} <small>({entry.answer.length} harf)</small></p>
        <div className="crossword-scroll"><div className="crossword-grid" style={{gridTemplateColumns:`repeat(${puzzle.cols}, minmax(0, 1fr))`,minWidth:puzzle.cols*26,maxWidth:puzzle.cols*42}}>
          {Array.from({length:puzzle.rows*puzzle.cols},(_,index)=>{
            const row=Math.floor(index/puzzle.cols), col=index%puzzle.cols, key=cellKey(row,col), cell=puzzle.cells.get(key)
            if (!cell) return <div className="crossword-block" key={key} aria-hidden="true"/>
            const wrong = checked && !!answers[key] && answers[key]!==cell.letter
            return <div key={key} className={'crossword-cell'+(selectedKeys.has(key)?' active':'')+(wrong?' incorrect':'')+(done?' solved':'')}>
              {cell.number && <span aria-hidden="true">{cell.number}</span>}
              <input ref={element=>{if(element) inputs.current.set(key,element);else inputs.current.delete(key)}} aria-label={`Satır ${row+1}, sütun ${col+1}${cell.number ? ', '+cell.number+' numara' : ''}`} aria-invalid={wrong} value={answers[key] ?? ''} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                onFocus={()=>{if(!selectedKeys.has(key)) setActive(puzzle.entries.findIndex(item=>entryCells(item).some(cell=>cellKey(cell.row,cell.col)===key)))}}
                onChange={event=>{
                  const value=event.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(-1)
                  setAnswers(previous=>({...previous,[key]:value}));setChecked(false)
                  if(value) {const index=selected.findIndex(cell=>cellKey(cell.row,cell.col)===key);const next=selected[index+1];if(next) focus(cellKey(next.row,next.col))}
                }}
                onKeyDown={event=>{
                  const delta:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}
                  if(delta[event.key]) {event.preventDefault();const [dr,dc]=delta[event.key];focus(cellKey(row+dr,col+dc))}
                  if(event.key==='Backspace' && !answers[key]) {event.preventDefault();const index=selected.findIndex(cell=>cellKey(cell.row,cell.col)===key);const previous=selected[index-1];if(previous) focus(cellKey(previous.row,previous.col))}
                }}/>
            </div>
          })}
        </div></div>
        <div className="actions mt-4"><button className="primary" onClick={()=>setChecked(true)}>Cevapları kontrol et</button><button className="secondary" onClick={()=>setResetPrompt(true)}>Temizle</button></div>
        {resetPrompt && <div className="inline-note">Bu bulmacadaki cevaplar silinsin mi? <button className="secondary" onClick={()=>{setAnswers({});setChecked(false);setResetPrompt(false)}}>Evet, temizle</button><button className="text-button" onClick={()=>setResetPrompt(false)}>Vazgeç</button></div>}
        <p role="status" className="puzzle-feedback">{done ? 'Tebrikler! Bulmacanın tamamını çözdün.' : checked ? `${correct} doğru harf · ${filled-correct} hatalı harf · ${puzzle.cells.size-filled} boş kare. Hatalı harfler kırmızı çerçeveli.` : `${filled} / ${puzzle.cells.size} kare dolu`}</p>
        <p className="puzzle-note">İpucuna tıklayarak kelime seç. Ok tuşlarıyla kareler arasında gezinebilirsin.</p>
      </section>
      <aside className="crossword-clues">{[false,true].map(down=><section className="panel padded" key={String(down)}><h2>{down?'↓ Yukarıdan aşağıya':'→ Soldan sağa'}</h2><ol>{puzzle.entries.map((item,index)=>item.down===down && <li key={item.word.id}><button className={active===index?'selected':''} aria-pressed={active===index} onClick={()=>choose(index)}><strong>{item.number}.</strong> {item.word.tr} <small>({item.answer.length})</small></button></li>)}</ol></section>)}</aside>
    </div>
  </>
}
