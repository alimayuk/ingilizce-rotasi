import 'fake-indexeddb/auto'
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
  expect(bank.wordById.size).toBe(120)
  expect(bank.sections.map(s=>s.level)).toEqual([...Array(8).fill('A1'),...Array(4).fill('A2')])
  for(const section of bank.sections){
    const questions=section.items.map(w=>wordQuestion(w,words))
    expect(questions.every(q=>q.language==='bg')).toBe(true)
    expect(isEvent({...newEvent({type:'session',quiz:createQuiz(section.id,'words','BG',questions,true)}),track:'bg'})).toBe(true)
  }
  for(const level of ['A1','A2'] as const)for(let page=1;page<=30;page++){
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
