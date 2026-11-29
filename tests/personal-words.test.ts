import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { loadLocal, loadPersonalList, storePersonalList } from '../src/persistence'
import { makeBank } from '../src/study-bank'
import { createQuiz, derive, grade, mergeEvents, wordQuestion } from '../src/learning'
import type { StudyEvent } from '../src/types'
import { parsePersonalText, readPersonalFile, readPersonalJson } from '../src/personal-words'

describe('kişisel Oxford eki', () => {
  const raw = [
    '© Oxford University Press 1 / 8', 'The Oxford 5000™', 'dispute n.', ', v. C1',
    'acid n. B2, adj. C1', 'full-time adj.', '/adv. B2', 'minute', '2 adj. C1',
    'strip (long narrow piece) n. C1', 'strip (remove clothes/a layer)', 'v. C1',
    'trillion number B2', '  1',
  ].join('\r\n')
  it('bölünmüş satırları, birden fazla türü ve eş yazımlı girdileri korur', () => {
    const items = parsePersonalText(raw)
    expect(items).toHaveLength(7)
    expect(items[0]).toMatchObject({en:'dispute',tags:[{pos:'n',level:'C1'},{pos:'v',level:'C1'}]})
    expect(items[1].tags).toEqual([{pos:'n',level:'B2'},{pos:'adj',level:'C1'}])
    expect(items[2].tags).toEqual([{pos:'adj',level:'B2'},{pos:'adv',level:'B2'}])
    expect(items[3]).toMatchObject({en:'minute',homograph:'2'})
    expect(items[4].id).not.toBe(items[5].id)
    expect(items[6].tags).toEqual([{pos:'number',level:'B2'}])
  })
  it('okunamayan bir girdi varsa yarım listeye başarı vermez', () => {
    expect(() => parsePersonalText(raw + '\nunknown x. C1')).toThrow('unknown x. C1')
    expect(() => readPersonalFile('{"version":1,"entries":[]}', 'json')).toThrow()
  })
  it('kullanıcı listelerini yerel olarak ayrı ayrı saklar', async () => {
    const entries = parsePersonalText(raw)
    const json = JSON.stringify({version:1,entries})
    expect(readPersonalFile(json,'json')).toEqual(entries)
    await storePersonalList('personal-a',entries)
    expect(await loadPersonalList('personal-a')).toEqual(entries)
    expect(await loadPersonalList('personal-b')).toBeUndefined()
    expect(await loadLocal('personal-a')).toEqual({cursor:0,events:[],pending:[]})
  })
  const personal = import.meta.glob<unknown>('../personal/*.local.json', { eager:true, import:'default' })
  it.skipIf(Object.keys(personal).length === 0)('sağlanan pakette 1.997 farklı girdi ve 1.994 farklı yazım içerir', () => {
    const entries = readPersonalJson(Object.values(personal)[0]).filter(entry=>!entry.collection)
    expect(entries).toHaveLength(1997)
    expect(new Set(entries.map(item => item.id)).size).toBe(1997)
    expect(new Set(entries.map(item => item.en)).size).toBe(1994)
    const bank = makeBank(entries)
    expect(bank.readyFromList).toBe(1997)
    expect(bank.words).toHaveLength(2110)
    expect(bank.sections).toHaveLength(211)
    expect(new Set(bank.words.map(word=>word.id)).size).toBe(2110)
    expect(bank.sections.every(section=>section.items.length===10)).toBe(true)
    for (const section of bank.sections.slice(bank.firstOxford)) {
      const word = section.items[0]
      const q = wordQuestion(word,bank.words)
      expect(q.options).toHaveLength(5)
      expect(q.options?.filter(option=>option.toLocaleLowerCase('tr')===q.correct.toLocaleLowerCase('tr'))).toHaveLength(1)
    }
    const first = bank.sections[bank.firstOxford]
    let quiz = createQuiz(first.id,'words','Oxford test',first.items.map(word=>wordQuestion(word,bank.words)),true)
    const start = Date.now()
    const log: StudyEvent[] = []
    for (const [i,question] of quiz.questions.entries()) {
      const answer = grade(quiz,question.correct)
      quiz = answer.quiz
      log.push({...answer,at:start+i,id:crypto.randomUUID()})
    }
    const p = derive(mergeEvents([],log))
    expect(p.completed.has(first.id)).toBe(true)
    expect(p.byWord.get(first.items[0].id)?.due).toBeTruthy()
  },15000)
  it.skipIf(Object.keys(personal).length === 0)('Oxford 3000 girdilerini ekler ve önceki Oxford bölüm kimliklerini korur', () => {
    const combined = readPersonalJson(Object.values(personal)[0])
    const baseline = makeBank(combined.filter(entry=>!entry.collection))
    const bank = makeBank(combined)
    expect(combined.filter(entry=>entry.collection==='oxford-3000')).toHaveLength(3004)
    expect(bank.readyFromList).toBe(5001)
    expect(bank.words).toHaveLength(5005)
    expect(bank.words.every(word=>word.enExample && word.trExample)).toBe(true)
    expect(combined.filter(entry=>entry.tags.some(tag=>tag.pos==='v')).every(entry=>entry.verb || entry.verbNote)).toBe(true)
    expect(bank.byEntry.get('oxford-3000:patient')?.tr).toBe('hasta')
    expect(bank.byEntry.get('oxford-3000:lie-1')?.verb?.v3).toBe('lain')
    expect(bank.byEntry.get('oxford-3000:lie-2-tell-a-lie')?.verb?.v3).toBe('lied')
    expect(bank.sections).toHaveLength(501)
    expect(bank.sections.slice(0,211).map(section=>section.id)).toEqual(baseline.sections.map(section=>section.id))
    expect(bank.firstOxford3000).toBe(211)
    expect(bank.byEntry.get('oxford-3000:ability')?.tr).toBeTruthy()
    expect(bank.byEntry.get('oxford-3000:fine')?.tr).toBe('iyi')
    expect(bank.byEntry.get('oxford-5000:fine')?.tr).toBe('ceza')
    expect(bank.byEntry.get('oxford-3000:may-proper')?.tr).toBe('mayıs')
    expect(bank.byEntry.get('oxford-3000:used-to-familiar-with-something')?.tr).toBe('alışkın')
    expect(bank.sections.every(section=>section.items.length===10)).toBe(true)
    const sample = bank.sections[bank.firstOxford3000].items[0]
    expect(wordQuestion(sample,bank.words).options).toHaveLength(5)
  })
})
