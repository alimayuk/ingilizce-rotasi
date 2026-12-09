import { createQuiz } from './learning'
import { cellKey, entryCells, type Entry } from './crossword'
import type { Question, StudyEvent } from './types'

export function puzzleResults(entries: Entry[], answers: Record<string,string>) {
  return entries.map(entry => {
    const selected = entryCells(entry).map(cell=>answers[cellKey(cell.row,cell.col)] || '_').join('')
    return {entry, selected, correct:selected === entry.answer}
  })
}

// Stable event IDs make a retried submission safe even after a reload or interrupted save.
export async function puzzleMistakeEvents(attempt: string, results: ReturnType<typeof puzzleResults>, at: number): Promise<StudyEvent[]> {
  return Promise.all(results.filter(result=>!result.correct).map(async ({entry,selected},index) => {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(attempt+':'+entry.word.id))).slice(0,16)
    bytes[6]=(bytes[6]&15)|80; bytes[8]=(bytes[8]&63)|128
    const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('')
    const id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
    const question: Question = {id:'puzzle-'+entry.word.id,wordId:entry.word.id,prompt:`${entry.word.tr} (${entry.answer.length} harf)`,correct:entry.word.en,input:true,language:'tr',explanation:`${entry.word.en} · ${entry.word.tr}`}
    const quiz = {...createQuiz('puzzle-'+attempt,'mistakes','Bulmaca kelimeleri',[question]),index:1,done:true,errors:1}
    return {id,at:at+index,type:'answer',source:'puzzle',question,selected,correct:false,module:'mistakes',quiz,learned:[]}
  }))
}
