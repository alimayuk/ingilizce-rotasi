import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { makeCrossword, cellKey, entryCells } from '../src/crossword'
import { createQuiz, derive, levels, mergeEvents, words, wordQuestion } from '../src/learning'
import { isEvent } from '../src/persistence'
import { puzzleMistakeEvents, puzzleResults } from '../src/puzzle-results'
import type { StudyEvent } from '../src/types'

describe('Bulmaca sonuçları',()=>{
  it('boş ve kısmi cevapları yanlış sayar; tam doğru kelimeyi yanlışlara eklemez',async()=>{
    const puzzle=makeCrossword(words,'A1',1)
    const answers:Record<string,string>={}
    for(const cell of entryCells(puzzle.entries[0])) answers[cellKey(cell.row,cell.col)]=cell.letter
    const results=puzzleResults(puzzle.entries,answers)
    expect(results[0].correct).toBe(true)
    expect(results.some(result=>!result.correct && result.selected.includes('_'))).toBe(true)
    const events=await puzzleMistakeEvents('attempt-1',results,Date.now())
    expect(events).toHaveLength(results.filter(result=>!result.correct).length)
    expect(events.every(isEvent)).toBe(true)
    expect(events.every(event=>event.type==='answer' && event.source==='puzzle' && !event.correct && !event.learned.length && !event.completion)).toBe(true)
    const active=createQuiz('active-lesson','words','Açık ders',[wordQuestion(words[0])])
    const session:StudyEvent={id:crypto.randomUUID(),at:Date.now()-100,type:'session',quiz:active}
    const progress=derive([session,...events])
    expect(progress.quiz).toEqual(active)
    expect(progress.lastTitle).toBe('Açık ders')
    expect(progress.mistakes).toHaveLength(events.length)
    expect(progress.started).toBe(0)
    expect(progress.completed.size).toBe(0)
    const retry=await puzzleMistakeEvents('attempt-1',results,Date.now()+100)
    expect(derive(mergeEvents(events,retry)).wrong).toBe(events.length)
    const next=await puzzleMistakeEvents('attempt-2',results,Date.now()+200)
    expect(derive(mergeEvents(events,next)).wrong).toBe(events.length*2)
  })
  it('tümü doğruysa yanlış kaydı üretmez',async()=>{
    const puzzle=makeCrossword(words,'A1',1)
    const answers=Object.fromEntries([...puzzle.cells].map(([key,cell])=>[key,cell.letter]))
    expect(await puzzleMistakeEvents('perfect',puzzleResults(puzzle.entries,answers),Date.now())).toEqual([])
  })
  it('ipucu kareleri hiçbir harfi örtmez ve her kelimenin başlangıcına yönelir',()=>{
    for(const level of levels) for(let edition=1;edition<=30;edition++) {
      const puzzle=makeCrossword(words,level,edition)
      for(const entry of puzzle.entries) {
        const row=entry.row-(entry.down?1:0),col=entry.col-(entry.down?0:1)
        expect(puzzle.cells.has(cellKey(row,col))).toBe(false)
      }
    }
  })
})
