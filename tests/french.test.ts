import 'fake-indexeddb/auto'
import { lessons, practiceQuestions, verbPractice } from '../src/french-lessons'
import { expect,it } from 'vitest'
import { frenchWords } from '../src/french'
import { makeBank } from '../src/study-bank'
import { derive, createQuiz, wordQuestion } from '../src/learning'
import { isEvent, newEvent } from '../src/persistence'
import { languageEvents } from '../src/language'
import { makeCrossword } from '../src/crossword'

it('Fransızca kartlar kaydedilebilir, bulmacalar tüm seviyelerde de oynanabilir',()=>{
  const bank=makeBank([],frenchWords)
  expect(bank.wordById.size).toBe(5005)
  for (const section of bank.sections){
    const questions=section.items.map(word=>wordQuestion(word,bank.words))
    expect(questions).toHaveLength(10)
    expect(isEvent({...newEvent({type:'session',quiz:createQuiz(section.id,'words','FR',questions,true)}),track:'fr'})).toBe(true)
  }
  for(const level of ['A1','A2','B1','B2','C1'])for(let i=1;i<=30;i++)expect(makeCrossword(bank.words,level,i).entries.length).toBeGreaterThan(1)
})
it('eski kayıtlar İngilizce kalır, Fransızca sıfırlama onları etkilemez',()=>{
  const events=[newEvent({type:'favorite',wordId:'en-test',value:true}),{...newEvent({type:'reset'}),track:'fr' as const}]
  expect(derive(languageEvents(events,'en')).favorites.has('en-test')).toBe(true)
  expect(derive(languageEvents(events,'fr')).favorites.size).toBe(0)
})

it('Fransızca kapsamı ve tüm ders testleri kayda uygun',()=>{
  const bank=makeBank([],frenchWords)
  expect(bank.words.filter(w=>w.enExample && w.trExample)).toHaveLength(5005)
  expect(new Set(bank.words.map(w=>w.enExample)).size).toBeGreaterThan(4900)
  const verbs=bank.words.filter(w=>w.conjugations)
  expect(verbs).toHaveLength(1252)
  expect(verbs.slice(0,70).every(w=>w.samples?.length===3)).toBe(true)
  for(let i=0;i<7;i++)expect(isEvent(newEvent({type:'session',quiz:verbPractice(verbs,i)}))).toBe(true)
  for(const [kind,count] of Object.entries({grammar:167,tenses:13,conversation:18,sentences:4}))expect(lessons.filter(l=>l.kind===kind)).toHaveLength(count)
  for(const lesson of lessons){
    const quiz=createQuiz(lesson.id,'grammar',lesson.title,practiceQuestions(lesson))
    expect(isEvent(newEvent({type:'session',quiz})),lesson.title).toBe(true)
  }
})
