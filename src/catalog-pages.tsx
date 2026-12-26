import { french, language, languageName } from './language'
import { useUrlString, useUrlPage, usePageBounds } from './url-state'
import { useMemo, useState } from 'react'
import { useCatalog } from './study-catalog'
import { MeaningCredit, SentenceCredit, WordExample, WordForms } from './meaning-credit'
import { LessonHelp } from './lesson-help'
import { remainingSectionWords, wordSectionDone, wordSectionQuestions, type makeBank } from './study-bank'
import { BookOpen, Check, CircleAlert, Clock, Library, LockKeyhole, Play, Search, Star } from 'lucide-react'
import { conversation, conversationQuestions, findLessons, grammar, lessonGroup, sentences, tenses, type Category } from './content'
import { searchText } from './search'
import examples from './data/verb-examples.json'
import extra from './data/extra-verbs.json'
import { createQuiz, levels, libraryTarget, moduleNames, verbQuestions, verbSections, verbs, wordQuestion, wordStatus, type Progress } from './learning'
import type { Lesson, Quiz, Word } from './types'
import { Back, Empty, Heading, IconTile, RowLink, nav } from './ui'
type Start = (quiz: Quiz) => void
export function sectionQuiz(verb: boolean, index: number, bank: ReturnType<typeof makeBank>, progress: Progress) {
  const group = verb ? verbSections[index] : wordSectionQuestions(bank.sections[index],progress)
  const id = verb ? 'vsec-' + (index+1) : bank.sections[index].id
  return createQuiz(id, verb ? 'verbs' : 'words', (verb ? 'Fiiller' : bank.sections[index].level) + ' · Bölüm ' + (index+1), verb ? verbQuestions(group) : group.map(word=>wordQuestion(word,bank.words)), true)
}
export function Sections({ verb, progress, start, resumeWords }: { verb: boolean; progress: Progress; start: Start; resumeWords: () => void }) {
  const [preview, setPreview] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const {bank} = useCatalog()
  const [page,setPage] = useUrlPage()
  const groups = verb ? verbSections : bank.sections.map(group=>group.items)
  const ids = verb ? verbSections.map((_,i)=>'vsec-'+(i+1)) : bank.sections.map(group=>group.id)
  const firstIncomplete = verb ? -1 : bank.sections.findIndex(section=>!wordSectionDone(section,progress))
  const activeWords = !verb && progress.quiz?.module === 'words' && !progress.quiz.done
  const legacy = useMemo(()=>verb ? [] : [...progress.wordCompletions.values()].filter(quiz=>!quiz.id.startsWith('wsec-level-')),[verb,progress.wordCompletions])
  const [level,setLevel] = useUrlString('level')
  const shown = groups.map((_,index)=>index).filter(index=>verb || !level || bank.sections[index].level===level)
  const pageSize = 15
  const pages = Math.ceil(shown.length/pageSize)
  const current = Math.min(page,Math.max(0,pages-1))
  usePageBounds(page,current)
  const offset = current*pageSize
  if (verb && (table || preview !== null)) return <><Back onClick={() => { setPreview(null); setTable(false) }}>Fiillere dön</Back><Heading title={table ? 'Fiil kılavuzu' : 'Fiiller · Bölüm ' + (preview! + 1)} description="Fiil biçimlerini bağlam içinde incele." action={preview !== null && <button className="primary" onClick={() => start(sectionQuiz(true,preview,bank,progress))}><Play size={17}/> Teste başla</button>}/><VerbGuide items={table ? verbs : groups[preview!]}/></>
  return <>
    <Heading title={verb ? 'Fiiller' : 'Kelime Öğren'} description={verb ? 'Düzenli ve düzensiz fiillerin V1, V2 ve V3 biçimlerini çalış.' : 'Sıradaki bölümü açmak için kalan kelimeleri art arda doğru cevapla.'}
      action={verb ? <button className="secondary" onClick={() => setTable(true)}>Fiil kılavuzu</button> : <span className="level-pill">{groups.length.toLocaleString('tr-TR')} bölüm hazır</span>}/>
    {!verb && <div className="inline-note"><BookOpen size={19}/><span>{bank.words.length.toLocaleString('tr-TR')} test kartı çalışmaya hazır.{language!=='en' && ' Seviyeler yaklaşık kullanım sıklığına göre düzenlendi.'}{bank.listSize>0 && ' Oxford listelerinden ' + bank.readyFromList.toLocaleString('tr-TR') + ' / ' + bank.listSize.toLocaleString('tr-TR') + ' girdi.'}</span></div>}
    {!verb && language==='en' && (!bank.listSize || bank.readyFromList<bank.listSize) && <a className="text-button back" href="#library">Oxford test kartlarını içe aktar</a>}
    {!verb && progress.started > 0 && <div className="inline-note"><Check size={19}/><span>{progress.started.toLocaleString('tr-TR')} kelime çalışıldı · {progress.wordCompletions.size.toLocaleString('tr-TR')} kelime testi tamamlandı.</span></div>}
    {legacy.length > 0 && <details className="panel padded topic-details mb-4"><summary>Önceki rotada tamamladığın bölümler ({legacy.length.toLocaleString('tr-TR')})</summary><ul>{legacy.map(quiz=><li key={quiz.id}>
      <span><strong>{quiz.title}</strong> · <span lang={language}>{quiz.questions.slice(0,3).map(question=>question.prompt).join(', ')}</span></span>
      <button className="secondary" onClick={()=>start(createQuiz(quiz.id,'words',quiz.title,quiz.questions,true))}>Tekrar çöz</button>
    </li>)}</ul></details>}
    {!verb && <div className="actions library-tabs">
      {(activeWords || firstIncomplete >= 0) && progress.started > 0 && <button className="primary" onClick={resumeWords}><Play size={17}/>{activeWords ? 'Kaldığım yerden devam et' : 'Sıradaki bölüme başla'}</button>}
      <label>Seviye <select value={level} onChange={e=>{setLevel(e.target.value);setPage(0)}}><option value="">Tüm seviyeler</option>{levels.filter(value=>bank.sections.some(section=>section.level===value)).map(value=><option key={value}>{value}</option>)}</select></label>
      {firstIncomplete >= pageSize && <button className="secondary" onClick={()=>{setLevel('');setPage(Math.floor(firstIncomplete/pageSize))}}>Açık bölümü göster</button>}
    </div>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shown.slice(offset,offset+pageSize).map(index => {
      const group = groups[index]
      const id = ids[index]
      const done = verb ? progress.completed.has(id) : wordSectionDone(bank.sections[index],progress)
      const section = verb ? null : bank.sections[index]
      const credited = section && section.required.length-remainingSectionWords(section,progress.byWord).length
      const locked = !done && (verb ? index > 0 && !progress.completed.has(ids[index-1]) : index !== firstIncomplete)
      return <article className={'panel section-card' + (locked ? ' locked' : '')} key={id}>
        <div><IconTile icon={done ? Check : locked ? LockKeyhole : BookOpen} accent={done ? 'mint' : locked ? 'quiet' : 'purple'}/><span className="tag">{group[0].level}</span></div>
        <small>Bölüm {index+1}</small><h2 lang={language}>{verb ? group[0].en + ' – ' + group.at(-1)!.en : group.slice(0,3).map(word => word.en).join(', ')}</h2><p>{group.length} {verb ? 'fiil' : 'kelime'} · {done ? 'Tamamlandı' : locked ? 'Kilitli' : 'Çalışmaya açık'}</p>
        {!done && !!credited && <p>{credited} / {section!.required.length} kelime çalışıldı</p>}
        <button className={locked ? 'secondary' : done ? 'secondary' : 'primary'} disabled={locked} onClick={() => verb ? setPreview(index) : start(sectionQuiz(false,index,bank,progress))}>{locked ? 'Önceki bölümü tamamla' : verb ? 'Fiilleri incele' : done ? 'Tekrar çöz' : 'Bölümü aç'}</button>
      </article>
    })}</div>
    {pages>1 && <div className="pagination"><button className="secondary" disabled={!current} onClick={()=>setPage(current-1)}>Önceki sayfa</button><span>{current+1} / {pages}</span><button className="secondary" disabled={current+1===pages} onClick={()=>setPage(current+1)}>Sonraki sayfa</button></div>}
  </>
}
function VerbGuide({ items }: { items: Word[] }) {
  return <><section className="panel padded lesson"><h2>Fiil biçimleri ne işe yarar?</h2>
    <p><strong>V1</strong> fiilin yalın hâlidir. I work, can work ve did work gibi yapılarda kullanılır.</p>
    <p><strong>V2</strong> Simple Past olumlu cümlesinde kullanılır. I worked yesterday.</p>
    <p><strong>V3</strong> have/has/had ile perfect yapılarda ve be ile edilgen yapılarda kullanılır. I have worked here for a year.</p>
    <p><strong>Düzenli fiiller</strong> V2 ve V3 için genellikle -ed alır (work → worked). Sonda e varsa -d yeterlidir (use → used). Ünsüz + y için -ied gelir (try → tried). Stop gibi bazı fiiller son ünsüzü çiftler (stopped).</p>
    <p>Düzensiz biçimleri ayrı ayrı öğren. Örneğin go → went → gone.</p>
  </section><div className="verb-guide">{items.map(word => {
    const verb = word.verb!, samples = word.samples ?? (examples as Record<string,string[]>)[word.en] ?? extra.find(item => item.en === word.en)?.samples
    return <details className="panel verb-row" key={word.id}><summary><strong lang={language}>{verb.v1}</strong><span lang={language}>{verb.v2}</span><span lang={language}>{verb.v3}</span><span>{word.tr}</span></summary><div className="examples"><p>{verb.irregular ? 'Düzensiz fiil' : 'Düzenli fiil'}</p>{samples?.map((sample,i) => <p key={sample}><strong>V{i+1}</strong> <span lang={language}>{sample}</span></p>)}{word.note && <p>{word.note}</p>}</div></details>
  })}</div></>
}
export function Lessons({ kind, progress, start }: { kind: 'grammar'|'tenses'; progress: Progress; start: Start }) {
  const [active, setActive] = useState<Lesson | null>(null)
  const [query,setQuery] = useUrlString('q')
  const [category,setCategory] = useUrlString('category')
  const list = kind === 'grammar' ? grammar : tenses
  const groups = [...new Set([...list.map(lessonGroup),'Zamanlar'])]
  const matching = useMemo(()=>findLessons(kind,query,category),[kind,query,category])
  if (active) return <><Back onClick={() => setActive(null)}>{moduleNames[kind]} derslerine dön</Back><Heading title={active.title} description={active.summary} action={<button className="primary" onClick={() => start(createQuiz(active.id,active.id.startsWith('t-') ? 'tenses' : 'grammar',active.title,active.questions))}><Play size={17}/> Konu testini çöz</button>}/>
    <section className="panel lesson padded"><h2>Kullanımı</h2><p>{active.usage}</p><h2>Benzer yapılardan farkı</h2><p>{active.compare}</p><h2>Dikkat edilecek noktalar</h2><p>{active.avoid === active.mistake ? active.avoid : active.avoid + ' ' + active.mistake}</p>
      {active.patterns && <dl className="pattern-list">{Object.entries(active.patterns).map(([key,value]) => <div key={key}><dt>{key}</dt><dd lang={key !== 'Formül' ? 'en' : undefined}>{value}</dd></div>)}</dl>}
      {active.passage && <><h2>Okuma metni</h2><div className="example" lang={language}>{active.passage}</div></>}
      {!!active.examples.length && <><h2>Örnekler</h2>{active.examples.map(example => <div className="example" key={example.en}><strong lang={language}>{example.en}</strong><span>{example.tr}</span>{example.note && <small>{example.note}</small>}</div>)}</>}
    </section><LessonHelp key={active.id} id={active.id}/></>
  return <><Heading title={moduleNames[kind]} description={kind === 'grammar' ? list.length+' ders ve alıştırma. Temel konulardan ileri yapılara ve okumaya geç.' : '12 zaman ve görünüş yapısını ve be going to kalıbını öğren.'}/>
    <div className="panel filters mb-4">
      <label className="search"><Search size={18}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ders veya konu ara" aria-label="Ders ara"/></label>
      {groups.length>1 && <select aria-label="Ders kategorisi" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Tüm kategoriler</option>{groups.map(group=><option key={group}>{group}</option>)}</select>}
    </div>
    {matching.length ? groups.map(group=>{
      const lessons = matching.filter(lesson=>lessonGroup(lesson)===group)
      return lessons.length ? <section key={group} className="mb-6">
        {groups.length>1 && <h2 className="mb-2 text-base font-semibold">{group}</h2>}
        <div className="grid gap-3 sm:grid-cols-2">{lessons.map(lesson => <RowLink key={lesson.id} title={lesson.title} description={progress.completed.has(lesson.id) ? 'Tamamlandı' : lesson.summary} icon={progress.completed.has(lesson.id) ? Check : nav[kind][1]} accent={progress.completed.has(lesson.id) ? 'mint' : kind === 'grammar' ? 'mint' : 'orange'} onClick={() => setActive(lesson)}/>)}</div>
      </section> : null
    }) : <Empty title="Ders bulunamadı" detail="Başka bir arama veya kategori dene."/>}</>
}
export function SentencePage({ start }: { start: Start }) {
  return <><Heading title="Cümle Kurma" description="Çevir, kelimeleri sırala ve eksik yerleri tamamla."/><div className="grid gap-3 sm:grid-cols-2">{sentences.map(set => <RowLink key={set.id} title={set.title} description={set.summary} icon={nav.sentences[1]} accent="blue" onClick={() => start(createQuiz(set.id,'sentences',set.title,set.questions))}/>)}</div></>
}
export function ConversationPage({ start, progress }: { start: Start; progress: Progress }) {
  const [category, setCategory] = useState<Category | null>(null)
  if (category) return <><Back onClick={() => setCategory(null)}>Günlük konuşmaya dön</Back><Heading title={category.title} description="İfadeleri gerçek konuşmalarda kullanılabilecek bağlamlarıyla öğren." action={<button className="primary" onClick={() => start(createQuiz(category.id,'conversation',category.title,conversationQuestions(category)))}><Play size={17}/> İfadeleri test et</button>}/>
    <section className="panel lesson padded">{category.phrases.map(phrase => <div className="example" key={phrase.en}><strong lang={language}>{phrase.en}</strong><span>{phrase.tr}</span><small>{phrase.note}</small></div>)}</section></>
  return <><Heading title="Günlük Konuşma" description="Günlük hayat, seyahat, arkadaşlık ve iş için İngilizce ifadeler."/><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{conversation.map(category => <RowLink key={category.id} title={category.title} description={progress.completed.has(category.id) ? 'Tamamlandı' : category.phrases.length + ' ifade ve test'} icon={nav.conversation[1]} accent="pink" onClick={() => setCategory(category)}/>)}</div></>
}
const pageSize = 24
export function LibraryPage({ progress, start, toggle, favoritesOnly = false, today }: { progress: Progress; start: Start; toggle: (id: string) => void; favoritesOnly?: boolean; today: string }) {
  const [query,setQuery] = useUrlString('q')
  const [level,setLevel] = useUrlString('level')
  const [pos,setPos] = useUrlString('pos')
  const [status,setStatus] = useUrlString('status')
  const [offset,setOffset] = useUrlPage()
  const [id,setId] = useState<string | null>(null)
  const {bank:{words,wordById}} = useCatalog()
  const parts = useMemo(()=>[...new Set(words.map(word=>word.pos))],[words])
  const chosen = id ? wordById.get(id) : undefined
  const term = searchText(query)
  const searchable = useMemo(()=>new Map(words.map(word=>[word.id,[word.en,word.tr,...word.alternatives].map(searchText)])),[words])
  const filtered = useMemo(() => words.filter(w => {
    const state = progress.byWord.get(w.id)
    return (!favoritesOnly || progress.favorites.has(w.id)) && (!level || level === w.level)
      && (!pos || pos === w.pos) && (!status || wordStatus(state,today) === status)
      && (!term || searchable.get(w.id)!.some(value=>value.includes(term)))
  }),[term,searchable,level,pos,status,favoritesOnly,progress,words,today])
  const actualOffset = Math.min(offset, Math.max(0, Math.ceil(filtered.length/pageSize)-1))
  usePageBounds(offset,actualOffset)
  if (chosen) return <><Back onClick={() => setId(null)}>{favoritesOnly ? 'Favorilere dön' : 'Kütüphaneye dön'}</Back><Heading title={chosen.en} description={[chosen.tr,...chosen.alternatives].join(' · ')} action={<button className="secondary" onClick={() => toggle(chosen.id)}><Star size={18} fill={progress.favorites.has(chosen.id) ? 'currentColor' : 'none'}/>{progress.favorites.has(chosen.id) ? 'Favoriden çıkar' : 'Favoriye ekle'}</button>}/><section className="panel padded lesson">
    <div className="actions"><span className="tag">{chosen.level}</span><span className="tag">{chosen.pos}</span><span className="tag">{wordStatus(progress.byWord.get(chosen.id),today)}</span></div>
    {chosen.sense && <p lang={language}>{chosen.sense}</p>}
    {french && chosen.note && <h2 lang="fr">{chosen.note}</h2>}<WordExample word={chosen}/>
    {chosen.meaningSource && !chosen.enExample && <p>Bu kart için örnek cümle henüz hazırlanmadı.</p>}
    <MeaningCredit word={chosen}/>
    <WordForms word={chosen}/>
  </section></>
  return <><Heading title={favoritesOnly ? 'Favoriler' : 'Kelime Kütüphanesi'} description={favoritesOnly ? 'Kaydettiğin kelimeleri incele ve bir test oluştur.' : words.length.toLocaleString('tr-TR') + (language==='en' && words.length < libraryTarget ? ' / ' + libraryTarget.toLocaleString('tr-TR') : '') + ' kelime kartı hazır.'} action={favoritesOnly && filtered.length > 0 && <button className="primary" onClick={() => start(createQuiz('favorite-practice-' + actualOffset + '-' + filtered[actualOffset*pageSize].id,'favorites','Favori kelimeler',filtered.slice(actualOffset*pageSize,(actualOffset+1)*pageSize).map(word=>wordQuestion(word,words))))}><Play size={17}/> {filtered.length > pageSize ? 'Bu sayfadan test' : 'Favori testi'}</button>}/>
  <div className="panel filters"><label className="search"><Search size={18}/><input type="search" value={query} onChange={e => {setQuery(e.target.value);setOffset(0)}} placeholder={languageName+" veya Türkçe ara"} aria-label="Kelime ara"/></label>
    <select aria-label="Seviye" value={level} onChange={e => {setLevel(e.target.value);setOffset(0)}}><option value="">Tüm seviyeler</option>{levels.filter(l=>language==='en' || words.some(w=>w.level===l)).map(l => <option key={l}>{l}</option>)}</select>
    <select aria-label="Kelime türü" value={pos} onChange={e => {setPos(e.target.value);setOffset(0)}}><option value="">Tüm kelime türleri</option>{parts.map(p => <option key={p}>{p}</option>)}</select>
    <select aria-label="Öğrenme durumu" value={status} onChange={e => {setStatus(e.target.value);setOffset(0)}}><option value="">Tüm durumlar</option>{['Henüz öğrenilmedi','Öğreniliyor','Tekrar gerekiyor','Pekiştirildi','Öğrenildi'].map(state=><option key={state}>{state}</option>)}</select>
  </div>
  {filtered.length === 0 ? <Empty title={favoritesOnly && !progress.favorites.size ? 'Favori kelimen yok' : 'Sonuç bulunamadı'} detail="Aramayı değiştirebilir veya kütüphaneden yeni kelimeler kaydedebilirsin." icon={favoritesOnly ? Star : Library}/> : <div className="panel word-list">{filtered.slice(actualOffset*pageSize,(actualOffset+1)*pageSize).map(word => <div className="word-row" key={word.id}><button className="word-link" onClick={() => setId(word.id)}><strong lang={language}>{french ? word.note ?? word.en : word.en}</strong><span>{word.tr}</span><small>{word.level}</small></button><button className={'icon-button star ' + (progress.favorites.has(word.id) ? 'starred' : '')} onClick={() => toggle(word.id)} aria-label={word.en + ' · favori'} aria-pressed={progress.favorites.has(word.id)}><Star size={19} fill={progress.favorites.has(word.id) ? 'currentColor' : 'none'}/></button></div>)}</div>}
  {filtered.length > pageSize && <div className="pagination"><button className="secondary" disabled={actualOffset===0} onClick={() => setOffset(actualOffset-1)}>Önceki</button><span>{actualOffset+1} / {Math.ceil(filtered.length/pageSize)}</span><button className="secondary" disabled={(actualOffset+1)*pageSize>=filtered.length} onClick={() => setOffset(actualOffset+1)}>Sonraki</button></div>}</>
}
export function Review({ progress, start }: { progress: Progress; start: Start }) {
  const {bank:{wordById,words}} = useCatalog()
  const due = progress.due.flatMap(id => wordById.get(id) ?? [])
  return <><Heading title="Aralıklı Tekrar" description="Kelimeleri 1, 3, 7, 15, 30, 60 ve 90 günlük aralıklarla tekrar et."/>
  {due.length<progress.due.length && <div className="inline-note">Oxford tekrarlarını açmak için kişisel kelime listesini bu cihazda içe aktar.</div>}
  {due.length ? <section className="panel padded lesson"><h2>{due.length} kelime tekrar bekliyor</h2><p>Her testte en fazla 30 kelime çalışabilirsin. Bir kelimeyi yanlış bilirsen ertesi gün yeniden gelir.</p><button className="primary" onClick={() => start(createQuiz('review-today','review','Bugünkü tekrarlar',due.slice(0,30).map(word=>wordQuestion(word,words))))}><Play size={17}/> Tekrara başla</button></section>
    : <Empty title="Bugünkü listen temiz" detail={progress.started ? 'Süresi dolan kelimeler burada görünecek.' : 'Bir kelime bölümünü bitirince ilk tekrar ertesi gün açılır.'} icon={Clock}/>}</>
}
export function Mistakes({ progress, start, today }: { progress: Progress; start: Start; today: string }) {
  const [filter,setFilter] = useUrlString('type')
  const [page,setPage] = useUrlPage()
  const {bank:{wordById}} = useCatalog()
  const list = progress.mistakes.filter(entry => !filter || (entry.question.wordId ? 'words' : entry.module) === filter)
  const current = Math.min(page, Math.max(0, Math.ceil(list.length/20)-1))
  usePageBounds(page,current)
  return <><Heading title="Yanlışlarım" description="En çok zorlandığın soruları incele ve yeniden dene." action={list.length > 0 && <button className="primary" onClick={() => start(createQuiz('mistake-practice-' + filter + '-' + current,'mistakes','Yanlışlarım testi',list.slice(current*20,current*20+20).map(x => x.question)))}><Play size={17}/> {list.length > 20 ? 'Bu sayfadaki yanlışları çöz' : 'Yanlışları tekrar çöz'}</button>}/>
    <label className="standalone-filter">Çalışma türü <select value={filter} onChange={e => {setFilter(e.target.value);setPage(0)}}><option value="">Tümü</option>{(['words','verbs','grammar','tenses','sentences','conversation'] as const).map(id => <option key={id} value={id}>{moduleNames[id]}</option>)}</select></label>
    {!list.length ? <Empty title="Bu grupta yanlış cevap yok" icon={CircleAlert}/> : <div className="grid gap-3 sm:grid-cols-2">{list.slice(current*20,current*20+20).map(entry => {
      const word = entry.question.wordId ? wordById.get(entry.question.wordId) : null
      return <article key={entry.question.id} className="panel padded mistake"><div className="actions"><span className="tag">{word ? wordStatus(progress.byWord.get(word.id),today) : moduleNames[entry.module]}</span><span className="tag mistake-tag">{entry.wrong} yanlış</span><span className="tag">{entry.correct} doğru</span></div><h2 lang={entry.question.language}>{entry.question.prompt}</h2><p>{entry.question.language === 'tr' ? entry.question.correct : word?.tr ?? entry.question.correct}</p>{word?.enExample && <><p><span lang={language}>{word.enExample}</span> · {word.trExample}</p><SentenceCredit credit={word.exampleCredit}/></>}<small>Son hata {new Date(entry.lastWrong!).toLocaleDateString('tr-TR', {timeZone:'Europe/Istanbul'})}</small></article>
    })}</div>}
    {list.length > 20 && <div className="pagination"><button className="secondary" disabled={!current} onClick={() => setPage(current-1)}>Önceki</button><span>{current+1} / {Math.ceil(list.length/20)}</span><button className="secondary" disabled={(current+1)*20>=list.length} onClick={() => setPage(current+1)}>Sonraki</button></div>}
  </>
}
