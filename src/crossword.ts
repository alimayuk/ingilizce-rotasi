import type { Word } from './types'

export interface Entry { word: Word; answer: string; row: number; col: number; down: boolean; number: number }
export interface Cell { row: number; col: number; letter: string; number?: number }
export const cellKey = (row: number, col: number) => `${row},${col}`
export function entryCells(entry: Entry) {
  return [...entry.answer].map((letter, index) => ({row: entry.row + (entry.down ? index : 0), col: entry.col + (entry.down ? 0 : index), letter}))
}
export function gridLetters(text:string) {
  return text.toUpperCase().replaceAll('Œ','OE').normalize('NFD').replaceAll('И\u0306','Й').replace(/\p{Diacritic}/gu,'')
}
function hash(text: string) {
  let value = 2166136261
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return value >>> 0
}
// Deterministic connected grid: only crossing cells may touch another answer.
export function makeCrossword(words: Word[], level: string, edition: number) {
  const candidates = [...words].filter(word => word.level === level && /^[A-ZА-Я]{3,12}$/.test(gridLetters(word.en)) && word.tr)
    .sort((a,b) => hash(`${edition}:${a.id}`) - hash(`${edition}:${b.id}`) || a.id.localeCompare(b.id))
  const unique = [...new Map(candidates.map(word => [gridLetters(word.en), word])).values()].slice(0,250)
  const placed: Entry[] = []
  const board = new Map<string, {letter: string; directions: boolean[]}>()
  const add = (entry: Entry) => {
    placed.push(entry)
    for (const cell of entryCells(entry)) {
      const key = cellKey(cell.row,cell.col)
      const previous = board.get(key)
      board.set(key,{letter:cell.letter,directions:[...(previous?.directions ?? []),entry.down]})
    }
  }
  if (unique.length) add({word:unique[0],answer:gridLetters(unique[0].en),row:8,col:Math.floor((17-gridLetters(unique[0].en).length)/2),down:false,number:0})
  for (let pass=0;pass<3 && placed.length<10;pass++) for (const word of unique) {
    if (placed.length >= 10) break
    const answer = gridLetters(word.en)
    if (placed.some(entry=>entry.answer===answer)) continue
    let best: Entry | undefined
    let bestScore = -Infinity
    for (const anchor of placed) for (const cell of entryCells(anchor)) for (let i=0;i<answer.length;i++) {
      if (answer[i] !== cell.letter) continue
      const down = !anchor.down
      const row = cell.row - (down ? i : 0), col = cell.col - (down ? 0 : i)
      const entry = {word,answer,row,col,down,number:0}
      const cells = entryCells(entry)
      const end = cells[cells.length-1]
      if (row<0 || col<0 || end.row>=17 || end.col>=17) continue
      if (board.has(cellKey(row-(down?1:0),col-(down?0:1))) || board.has(cellKey(end.row+(down?1:0),end.col+(down?0:1)))) continue
      let crossings = 0
      const valid = cells.every(cell => {
        const existing = board.get(cellKey(cell.row,cell.col))
        if (existing) {
          crossings++
          return existing.letter === cell.letter && !existing.directions.includes(down)
        }
        return !board.has(cellKey(cell.row+(down?0:1),cell.col+(down?1:0))) && !board.has(cellKey(cell.row-(down?0:1),cell.col-(down?1:0)))
      })
      const score = crossings*100 - Math.abs(row-8) - Math.abs(col-8)
      if (valid && crossings && score>bestScore) {best=entry;bestScore=score}
    }
    if (best) add(best)
  }
  const all = placed.flatMap(entryCells)
  const minRow = Math.min(...all.map(cell=>cell.row),0 + (all.length ? 17 : 0))
  const minCol = Math.min(...all.map(cell=>cell.col),0 + (all.length ? 17 : 0))
  const entries = placed.map(entry=>({...entry,row:entry.row-minRow,col:entry.col-minCol})).sort((a,b)=>a.row-b.row || a.col-b.col)
  const starts = new Map<string,number>()
  for (const entry of entries) {
    const key = cellKey(entry.row,entry.col)
    if (!starts.has(key)) starts.set(key,starts.size+1)
    entry.number=starts.get(key)!
  }
  const cells = new Map<string,Cell>()
  for (const entry of entries) for (const cell of entryCells(entry)) {
    const key = cellKey(cell.row,cell.col)
    cells.set(key,{...cell,number:starts.get(key)})
  }
  return {entries,cells,rows:Math.max(0,...[...cells.values()].map(cell=>cell.row+1)),cols:Math.max(0,...[...cells.values()].map(cell=>cell.col+1))}
}
