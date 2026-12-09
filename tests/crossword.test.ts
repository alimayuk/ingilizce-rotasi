import { describe, expect, it } from 'vitest'
import { cellKey, entryCells, makeCrossword } from '../src/crossword'
import { levels, words } from '../src/learning'
import { pageIndex, parseRoute } from '../src/url-state'

describe('Kare bulmaca',()=>{
  it('Her seviyede deterministik, kesişen ve tutarlı kareler üretir',()=>{
    for(const level of levels) for(let edition=1;edition<=30;edition++) {
      const puzzle=makeCrossword(words,level,edition)
      if (!puzzle.entries.length) continue
      expect(puzzle.entries.length).toBeGreaterThan(1)
      expect(puzzle.rows).toBeLessThanOrEqual(17)
      expect(puzzle.cols).toBeLessThanOrEqual(17)
      expect(new Set(puzzle.entries.map(entry=>entry.answer)).size).toBe(puzzle.entries.length)
      for(const entry of puzzle.entries) {
        expect(entry.word.level).toBe(level)
        expect(entry.number).toBeGreaterThan(0)
        for(const cell of entryCells(entry)) expect(puzzle.cells.get(cellKey(cell.row,cell.col))?.letter).toBe(cell.letter)
      }
      // Every answer must be reachable from the first through shared cells.
      const connected=new Set([puzzle.entries[0]])
      for(let pass=0;pass<puzzle.entries.length;pass++) for(const entry of puzzle.entries) {
        const keys=new Set([...connected].flatMap(entryCells).map(cell=>cellKey(cell.row,cell.col)))
        if(entryCells(entry).some(cell=>keys.has(cellKey(cell.row,cell.col)))) connected.add(entry)
      }
      expect(connected.size).toBe(puzzle.entries.length)
    }
    expect(makeCrossword(words,'A1',1)).toEqual(makeCrossword([...words].reverse(),'A1',1))
    expect(makeCrossword(words,'A1',1).entries).not.toEqual(makeCrossword(words,'A1',2).entries)
  })
  it('boş katalogda hata vermez',()=>{
    expect(makeCrossword([],'C1',1).cells.size).toBe(0)
  })
})
describe('URL durumu',()=>{
  it('sayfa ve Türkçe aramayı ayrıştırır, eski bağlantıları korur',()=>{
    expect(parseRoute('#library').page).toBe('library')
    const route=parseRoute('#library?p=2&q=%C3%B6%C4%9Fren&level=A1')
    expect(route.params.get('q')).toBe('öğren')
    expect(pageIndex(route.params.get('p'))).toBe(1)
    expect(route.params.get('level')).toBe('A1')
  })
  it('geçersiz sayfaları güvenli biçimde ilk sayfaya taşır',()=>{
    for(const value of [null,'-1','0','NaN','Infinity','1.5','999999999999999999999']) expect(pageIndex(value)).toBe(0)
  })
})
