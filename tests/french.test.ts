import 'fake-indexeddb/auto'
import { expect,it } from 'vitest'
import { frenchWords } from '../src/french'
import { makeBank } from '../src/study-bank'
import { derive, createQuiz, wordQuestion } from '../src/learning'
import { isEvent, newEvent } from '../src/persistence'
import { languageEvents } from '../src/language'
import { makeCrossword } from '../src/crossword'

it('Fransızca kartlar kaydedilebilir, bulmacalar iki seviyede de oynanabilir',()=>{
  const bank=makeBank([],frenchWords)
  expect(bank.wordById.size).toBe(100)
  for (const section of bank.sections){
    const questions=section.items.map(word=>wordQuestion(word,bank.words))
    expect(questions).toHaveLength(10)
    expect(isEvent({...newEvent({type:'session',quiz:createQuiz(section.id,'words','FR',questions,true)}),track:'fr'})).toBe(true)
  }
  for(const level of ['A1','A2'])for(let i=1;i<=30;i++)expect(makeCrossword(bank.words,level,i).entries.length).toBeGreaterThan(1)
})
it('eski kayıtlar İngilizce kalır, Fransızca sıfırlama onları etkilemez',()=>{
  const events=[newEvent({type:'favorite',wordId:'en-test',value:true}),{...newEvent({type:'reset'}),track:'fr' as const}]
  expect(derive(languageEvents(events,'en')).favorites.has('en-test')).toBe(true)
  expect(derive(languageEvents(events,'fr')).favorites.size).toBe(0)
})
