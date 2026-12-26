import 'fake-indexeddb/auto'
import { lessons, courseVerbs, practiceQuestions, verbPractice } from '../src/french-lessons'
import { levels } from '../src/learning'
import { readPersonalJson } from '../src/personal-words'
import { vi } from 'vitest'
vi.mock('../src/language',async importOriginal=>({...await importOriginal<typeof import('../src/language')>(),bulgarian:true,language:'bg',languageName:'Bulgarca'}))
import { it, expect } from 'vitest'
import { words } from '../src/bulgarian'
import { makeBank } from '../src/study-bank'
import { wordQuestion, createQuiz } from '../src/learning'
import { isEvent, newEvent, storeLocal, loadLocal } from '../src/persistence'
import { languageEvents } from '../src/language'
import { makeCrossword, gridLetters } from '../src/crossword'
import { searchText } from '../src/search'

it('Bulgarca kartlar ve bulmacalar Kiril harflerini korur',()=>{
  expect(searchText('ЧАЙ')).toBe('чай')
  expect(gridLetters('чай')).toBe('ЧАЙ')
  const bank=makeBank([],words)
  expect(bank.wordById.size).toBe(5005)
  expect(bank.sections.map(s=>s.level)).toEqual(bank.sections.map(s=>s.level).sort())
  for(const section of bank.sections){
    const questions=section.items.map(w=>wordQuestion(w,words))
    expect(questions.every(q=>q.language==='bg')).toBe(true)
    expect(isEvent({...newEvent({type:'session',quiz:createQuiz(section.id,'words','BG',questions,true)}),track:'bg'})).toBe(true)
  }
  for(const level of levels)for(let page=1;page<=30;page++){
    expect(makeCrossword(words,level,page).entries.length).toBeGreaterThan(1)
  }
})
it('Hesaplar ve diller arasında ilerleme paylaşılmaz',async()=>{
  const bg={...newEvent({type:'favorite',wordId:words[0].id,value:true}),track:'bg' as const}
  await storeLocal('account-a',[bg,newEvent({type:'time',seconds:1})],true)
  const {events}=await loadLocal('account-a')
  expect(languageEvents(events,'bg')).toEqual([bg])
  expect(languageEvents(events,'fr')).toHaveLength(0)
  expect(languageEvents(events,'en')).toHaveLength(1)
  expect((await loadLocal('account-b')).events).toHaveLength(0)
})

it('İngilizce rota ile her seviyedeki kart ve bölüm sayıları eşleşir',()=>{
  const personal=import.meta.glob<unknown>('../personal/*.local.json',{eager:true,import:'default'})
  const bank=makeBank([],words)
  const counts=(list:typeof bank.words)=>levels.map(level=>list.filter(word=>word.level===level).length)
  if(Object.keys(personal).length){
    const en=makeBank(readPersonalJson(Object.values(personal)[0]))
    expect(counts(bank.words)).toEqual(counts(en.words))
    expect(bank.sections.length).toBe(en.sections.length)
  }
  expect(counts(bank.words)).toEqual([875,819,708,1303,1300])
  expect(bank.sections).toHaveLength(502)
  expect(words.every(w=>w.enExample && w.trExample && w.tr && w.en)).toBe(true)
  expect(new Set(words.map(w=>w.enExample)).size).toBe(5005)
  const verbs=courseVerbs(bank.words)
  expect(verbs).toHaveLength(1252)
  for(const w of verbs){
    expect(w.conjugations![0][0]).toBe(w.en)
    expect(w.conjugations!.every(r=>r.length===6 && r.every(s=>s.trim()))).toBe(true)
  }
  expect(verbs.slice(0,70).every(w=>w.samples?.length===3)).toBe(true)
  for(let i=0;i<7;i++){
    const quiz=verbPractice(verbs,i)
    expect(quiz.id).toBe('bg-conj-'+i)
    expect(isEvent({...newEvent({type:'session',quiz}),track:'bg'})).toBe(true)
  }
})
it('Bulgarca ders, örnek ve soru sayıları İngilizceyle eşleşir',()=>{
  for(const [kind,count,examples,questions] of [['grammar',167,260,301],['tenses',13,13,26],['sentences',4,24,24],['conversation',18,54,54]] as const){
    const group=lessons.filter(l=>l.kind===kind)
    expect(group).toHaveLength(count)
    expect(group.flatMap(l=>l.examples)).toHaveLength(examples)
    expect(group.flatMap(practiceQuestions)).toHaveLength(questions)
  }
  expect(lessons.filter(l=>l.passage)).toHaveLength(2)
  for(const l of lessons){
    const quiz=createQuiz(l.id,'grammar',l.title,practiceQuestions(l))
    expect(isEvent({...newEvent({type:'session',quiz}),track:'bg'}),l.title).toBe(true)
  }
})
