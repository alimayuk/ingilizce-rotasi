import { useMemo, useState } from 'react'
import { bulgarian, language, languageName } from './language'
import bgData from './data/bg-lessons.json'
import data from './data/fr-lessons.json'
import { createQuiz, moduleNames, shuffle, levels } from './learning'
import { Back, Heading, RowLink, nav } from './ui'
import type { Question, Quiz, Word } from './types'
import { searchText } from './search'
import { useUrlString, useUrlPage, usePageBounds } from './url-state'
import { Listen } from './listen'
import { LessonHelp } from './lesson-help'
import { WordExample, WordForms } from './meaning-credit'
import { useCatalog } from './study-catalog'

type Kind = 'verbs'|'grammar'|'tenses'|'conversation'|'sentences'
export const lessons:typeof data=bulgarian ? bgData : data
type Lesson=typeof lessons[number]
type Props={kind:Kind;start:(quiz:Quiz)=>void;completed:Set<string>}
export function practiceQuestions(item:Lesson):Question[]{
  const questions=item.examples.map(([fr,tr],i):Question=>{
    const common={id:item.id+'-'+i,explanation:fr+' · '+tr+'\n'+item.summary}
    if(item.kind==='conversation'||(item.kind==='grammar' && i%2===1)){
      const alternatives=[...new Set(lessons.filter(l=>l.kind===item.kind && l!==item).flatMap(l=>l.examples.map(e=>e[1])))].filter(t=>t!==tr)
      return {...common,prompt:fr,language:bulgarian?'bg':'fr',correct:tr,options:[tr,...shuffle(alternatives).slice(0,4)]}
    }
    const base={...common,prompt:tr,language:'tr' as const,correct:fr}
    if(item.kind==='sentences' && i%3===1){
      const parts=fr.split(' ')
      const correct=parts[1]
      parts[1]='___'
      return {...base,prompt:parts.join(' '),context:tr,language:bulgarian?'bg':'fr',input:true,correct}
    }
    return {...base,...(item.kind==='sentences' && i%3!==2 ? {tokens:fr.split(' ')} : {input:true})}
  })
  if(item.passage && item.check){
    const [prompt,correct,...rest]=item.check
    questions.push({id:item.id+'-reading',prompt,language:'tr',context:item.passage,correct,options:[correct,...rest],explanation:item.passage})
  }
  return questions
}
export function FrenchLessons({kind,start,completed}:Props) {
  const [active,setActive]=useState<Lesson>()
  const [query,setQuery]=useUrlString('q')
  const [group,setGroup]=useUrlString('category')
  const all=lessons.filter(item=>item.kind===kind)
  const groups=[...new Set(all.map(item=>item.group))]
  const list=all.filter(item=>(!group||item.group===group)&&searchText([item.title,item.summary,item.group,item.passage && "Okuma anlama",...item.examples.flat()].join(' ')).includes(searchText(query)))
  if(active)return <><Back onClick={()=>setActive(undefined)}>Derslere dön</Back><Heading title={active.title} description={active.summary}/><section className="panel lesson padded">{active.passage && <><h2>Okuma metni</h2><p lang={language}>{active.passage}</p><Listen text={active.passage}/></>}<h2>Örnekler</h2>{active.examples.map(([fr,tr])=><div className="example" key={fr}><strong lang={language}>{fr}</strong><span>{tr}</span><Listen text={fr}/></div>)}<button className="primary" onClick={()=>start(createQuiz(active.id,kind,active.title,practiceQuestions(active)))}>Konu testini çöz</button></section><LessonHelp key={active.id} id={active.id}/></>
  return <><Heading title={moduleNames[kind]} description={languageName+' · '+all.length+' ders'}/>
  <div className="panel filters mb-4"><input className="search" type="search" placeholder="Ders veya ifade ara" aria-label="Ders ara" value={query} onChange={e=>setQuery(e.target.value)}/>{groups.length>1 && <select aria-label="Ders kategorisi" value={group} onChange={e=>setGroup(e.target.value)}><option value="">Tüm kategoriler</option>{groups.map(g=><option key={g}>{g}</option>)}</select>}</div>
  {groups.map(g=>{
    const items=list.filter(item=>item.group===g)
    return items.length>0 && <section className="mb-6" key={g}><h2 className="mb-2">{g}</h2><div className="grid gap-3 sm:grid-cols-2">{items.map(item=><RowLink key={item.id} title={item.title} description={completed.has(item.id)?'Tamamlandı':item.summary} icon={nav[kind][1]} accent="purple" onClick={()=>{setActive(item);window.scrollTo(0,0)}}/>)}</div></section>
  })}{!list.length && <p>Ders bulunamadı.</p>}
  {!bulgarian && kind==='verbs' && <FrenchVerbs start={start} completed={completed}/>}</>
}
const pronouns=['je','tu','il / elle','nous','vous','ils / elles']
const tenseNames=['Présent','Imparfait','Futur simple']
export function verbPractice(words:Word[],index:number){
  const questions=words.slice(index*10,index*10+10).map((word,i):Question=>{
    const person=(i+index)%6, tense=(i+index)%3
    const correct=word.conjugations![tense][person]
    const options=shuffle([...new Set(word.conjugations!.flat())].filter(x=>x!==correct && x!=='NA')).slice(0,4)
    const prompt=word.en+' · '+tenseNames[tense]+' · '+pronouns[person]
    return {id:'fr-conj-'+word.id,prompt,context:word.tr,correct,language:'fr',options:[correct,...options],explanation:prompt+' → '+correct}
  })
  return createQuiz('fr-conj-'+index,'verbs','Fiiller · Bölüm '+(index+1),questions,true)
}
function FrenchVerbs({start,completed}:Omit<Props,'kind'>){
  const {bank:{words}}=useCatalog()
  const verbs=useMemo(()=>words.filter(w=>w.conjugations),[words])
  const [term,setTerm]=useUrlString('verb')
  const [level,setLevel]=useUrlString('level')
  const [page,setPage]=useUrlPage()
  const matches=verbs.filter(w=>(!level||w.level===level)&&searchText(w.en+' '+w.tr).includes(searchText(term)))
  const pages=Math.max(1,Math.ceil(matches.length/20)),current=Math.min(page,pages-1)
  usePageBounds(page,current)
  return <><Heading title="Fiil bölümleri" description="Her bölümde 10 fiilin çekimini çalış."/>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">{Array.from({length:7},(_,i)=>{
      const locked=i>0&&!completed.has('fr-conj-'+(i-1))
      return <article key={i} className="panel padded"><h2>Bölüm {i+1}</h2><p className="my-3" lang={language}>{verbs.slice(i*10,i*10+3).map(w=>w.en).join(', ')}</p><button className="secondary" disabled={locked} onClick={()=>start(verbPractice(verbs,i))}>{locked?'Önceki bölümü tamamla':completed.has('fr-conj-'+i)?'Tekrar çöz':'Teste başla'}</button></article>
    })}</div>
    <Heading title="Fiil kılavuzu" description={verbs.length.toLocaleString('tr-TR')+' fiil · Şimdiki, geçmiş ve gelecek zaman'}/>
    <div className="panel filters mb-4"><input className="search" type="search" aria-label="Fiil ara" placeholder="Fransızca veya Türkçe ara" value={term} onChange={e=>setTerm(e.target.value)}/><select aria-label="Fiil seviyesi" value={level} onChange={e=>setLevel(e.target.value)}><option value="">Tüm seviyeler</option>{levels.map(l=><option key={l}>{l}</option>)}</select></div>
    <div className="verb-guide">{matches.slice(current*20,current*20+20).map(word=><details key={word.id} className="panel padded lesson"><summary><b lang={language}>{word.en}</b> · {word.tr} · {word.level}</summary><WordForms word={word}/><WordExample word={word}/></details>)}</div>
    {!matches.length && <p>Fiil bulunamadı.</p>}
    {pages>1 && <div className="pagination"><button className="secondary" disabled={!current} onClick={()=>setPage(current-1)}>Önceki</button>{current+1} / {pages}<button className="secondary" disabled={current+1===pages} onClick={()=>setPage(current+1)}>Sonraki</button></div>}
  </>
}
