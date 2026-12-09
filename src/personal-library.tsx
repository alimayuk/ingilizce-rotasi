import { useUrlString, useUrlBoolean, useUrlPage, usePageBounds, updateParams } from './url-state'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { BookOpen, Library, Search, Upload } from 'lucide-react'
import { useCatalog } from './study-catalog'
import { MeaningCredit, WordExample, WordForms } from './meaning-credit'
import { personalKey, posLabels, type PersonalWord } from './personal-words'
import { Back, Empty, Heading } from './ui'
const number = new Intl.NumberFormat('tr-TR')
const pageSize = 24
const normalize = (str: string, lang: 'en'|'tr') => str.trim().toLocaleLowerCase(lang).normalize('NFC')
export function LibraryTabs({ children }: { children: ReactNode }) {
  const {entries,loading,loadError,importList} = useCatalog()
  const [tab] = useUrlString('tab')
  const personal = tab === 'oxford'
  const setPersonal = (value: boolean) => updateParams({tab: value ? 'oxford' : null, p:'1', q:null, level:null, pos:null, status:null, collection:null, ready:null})
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [saving,setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => {
    if (!file) return
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const count = await importList(file)
      setNotice(number.format(count) + ' girdi bu tarayıcıya kaydedildi.')
    } catch (e) { setError(e instanceof SyntaxError ? 'Dosya geçerli JSON içermiyor.' : e instanceof Error ? e.message : 'Liste kaydedilemedi.') }
    finally { setSaving(false); if (fileInput.current) fileInput.current.value = '' }
  }
  return <>
    <div className="actions library-tabs" role="group" aria-label="Kelime kütüphanesi görünümü">
      <button className={personal ? 'secondary' : 'primary'} aria-pressed={!personal} onClick={() => setPersonal(false)}><BookOpen size={17}/> Ders kartları</button>
      <button className={personal ? 'primary' : 'secondary'} aria-pressed={personal} onClick={() => setPersonal(true)}><Library size={17}/> Oxford listeleri{entries.length > 0 && ' · ' + number.format(entries.length)}</button>
    </div>
    {!personal ? children : <>
      <div className="actions library-import">
        <button className="secondary" onClick={() => fileInput.current?.click()} disabled={loading || saving}><Upload size={17}/> {saving ? 'İçe aktarılıyor…' : 'Kelime listesi içe aktar'}</button>
        <input ref={fileInput} hidden type="file" accept=".txt,.json,text/plain,application/json" onChange={event => void importFile(event.target.files?.[0])}/>
      </div>
      {notice && <div className="inline-note" role="status">{notice}</div>}
      {(error || loadError) && <div className="alert" role="alert">{error || loadError}</div>}
      {loading ? <div className="loading" role="status">Kelime listesi açılıyor…</div>
        : entries.length ? <PersonalList key={entries[0].id + '-' + entries.length} entries={entries}/>
        : <Empty icon={Library} title="Oxford listelerini aç" detail="Paylaştığın .txt dosyasını veya proje paketindeki personal/word-list.local.json dosyasını içe aktar. Liste bu tarayıcıya kaydedilir."/>}
    </>}
  </>
}
function PersonalList({ entries }: { entries: PersonalWord[] }) {
  const {bank:{byEntry}} = useCatalog()
  const [collection,setCollection] = useUrlString('collection')
  const [query,setQuery] = useUrlString('q')
  const [level,setLevel] = useUrlString('level')
  const [pos,setPos] = useUrlString('pos')
  const [readyOnly,setReadyOnly] = useUrlBoolean('ready')
  const [selected,setSelected] = useState<PersonalWord | null>(null)
  const [page,setPage] = useUrlPage()
  const sorted = useMemo(() => [...entries].sort((a,b) => a.en.localeCompare(b.en,'en')), [entries])
  const ready = useMemo(() => entries.filter(entry => byEntry.has(personalKey(entry))).length, [entries,byEntry])
  const matches = useMemo(() => sorted.filter(entry => {
    const card = byEntry.get(personalKey(entry))
    const english = normalize(entry.en,'en').includes(normalize(query,'en'))
    const turkish = card?.alternatives.concat(card.tr).some(word => normalize(word,'tr').includes(normalize(query,'tr')))
    const tagMatch = entry.tags.some(tag => (!level || tag.level === level) && (!pos || tag.pos === pos))
    return (!collection || (entry.collection ?? 'oxford-5000') === collection) && (!readyOnly || Boolean(card)) && tagMatch && (english || turkish)
  }),[sorted,query,level,pos,readyOnly,collection,byEntry])
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const current = Math.min(page,pages-1)
  usePageBounds(page,current)
  if (selected) {
    const card = byEntry.get(personalKey(selected))
    return <><Back onClick={() => setSelected(null)}>Oxford listelerine dön</Back><Heading title={selected.en} description={card && [card.tr,...card.alternatives].join(' · ')}/>
      <section className="panel lesson padded"><Tags entry={selected}/>
        {selected.sense && <p className="personal-sense"><strong>Listedeki anlam ayrımı</strong> <span lang="en">{selected.sense}</span></p>}
        {selected.homograph && <p className="personal-sense">Eş yazımlı girdi {selected.homograph}</p>}
        {card ? <>
          <WordExample word={card}/>
          <WordForms word={card}/>
          {!card.enExample && <p>Bu kart için örnek cümle henüz hazırlanmadı.</p>}
          <MeaningCredit word={card}/>
        </> : <p className="personal-sense">Bu girdi için Türkçe çalışma kartı henüz hazırlanmadı.</p>}
        <a className="text-button" href={'https://www.oxfordlearnersdictionaries.com/search/english/?q='+encodeURIComponent(selected.en)} target="_blank" rel="noreferrer">Oxford sözlüğünde aç</a>
      </section></>
  }
  return <>
    <Heading title="Oxford listeleri" description={number.format(entries.length) + ' girdi · ' + number.format(ready) + ' Türkçe test kartı hazır'}/>
    <div className="actions library-tabs"><label>Kaynak liste <select value={collection} onChange={e=>{setCollection(e.target.value);setPage(0)}}><option value="">Tümü</option><option value="oxford-3000">Oxford 3000</option><option value="oxford-5000">Oxford 5000 eki</option></select></label></div>
    <div className="panel filters">
      <label className="search"><Search size={18}/><input type="search" value={query} onChange={e => {setQuery(e.target.value);setPage(0)}} placeholder="İngilizce veya hazır Türkçe anlamı ara" aria-label="Oxford listesinde ara"/></label>
      <select aria-label="Oxford seviyesi" value={level} onChange={e => {setLevel(e.target.value);setPage(0)}}><option value="">Tüm seviyeler</option>{[...new Set(entries.flatMap(entry => entry.tags.map(t => t.level)))].sort().map(l => <option key={l}>{l}</option>)}</select>
      <select aria-label="Oxford kelime türü" value={pos} onChange={e => {setPos(e.target.value);setPage(0)}}><option value="">Tüm türler</option>{Object.entries(posLabels).map(([key,label]) => <option value={key} key={key}>{label}</option>)}</select>
      <label className="switch"><input type="checkbox" checked={readyOnly} onChange={e => {setReadyOnly(e.target.checked);setPage(0)}}/> Türkçe kartı hazır</label>
    </div>
    {matches.length ? <div className="panel word-list">{matches.slice(current*pageSize,(current+1)*pageSize).map(entry => {
      const card = byEntry.get(personalKey(entry))
      return <button className="personal-word-row" key={personalKey(entry)} onClick={() => setSelected(entry)}>
        <span><strong lang="en">{entry.en}</strong>{entry.homograph && <sup>{entry.homograph}</sup>}{(card || entry.sense) && <small lang={card ? 'tr' : 'en'}>{card?.tr ?? entry.sense}</small>}</span>
        <Tags entry={entry}/>
      </button>
    })}</div> : <Empty icon={Library} title="Sonuç bulunamadı" detail="Aramayı veya filtreleri değiştir."/>}
    {pages>1 && <div className="pagination"><button className="secondary" disabled={current===0} onClick={() => setPage(current-1)}>Önceki</button><span>{current+1} / {pages}</span><button className="secondary" disabled={current+1===pages} onClick={() => setPage(current+1)}>Sonraki</button></div>}
  </>
}
function Tags({ entry }: { entry: PersonalWord }) {
  return <span className="actions">{entry.tags.map(tag => <span className="tag" key={tag.pos+'-'+tag.level}>{tag.level} · {posLabels[tag.pos]}</span>)}</span>
}
