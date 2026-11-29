import { chunks, wordSections, words } from './learning'
import { personalKey, posLabels, type PersonalWord } from './personal-words'
import type { Word } from './types'

const curatedByEnglish = new Map(words.map(word => [word.en, word]))
function curatedWord(entry: PersonalWord) {
  const word = curatedByEnglish.get(entry.en)
  return word && entry.tags.some(tag => tag.level === word.level && posLabels[tag.pos] === word.pos) ? word : undefined
}
function personalStudyWord(entry: PersonalWord): Word | undefined {
  const from3000 = entry.collection === 'oxford-3000'
  if (!from3000) {
    const curated = curatedWord(entry)
    if (curated) return curated
  }
  const study = entry.study
  const tag = entry.tags.find(tag => tag.pos === study?.pos && tag.level !== 'C2')
  if (!study || !tag || tag.level === 'C2') return
  return {
    id: (from3000 ? 'ox3-' : 'ox-') + entry.id, en: entry.en, tr:study.tr,
    alternatives:study.alternatives, excluded:study.excluded, pos:posLabels[tag.pos],
    level:tag.level, enExample:entry.example?.en ?? '', trExample:entry.example?.tr ?? '',
    exampleCredit:entry.example?.credit, sense:entry.sense, meaningSource:study.origin,
  }
}
function grouped(items: Word[]) {
  const sections = chunks(items,10)
  const last = items.length % 10
  if (last) sections.push([...items.slice(-last), ...words.slice(-10+last)])
  return sections.map(items => ({items,id:'wsec-ox-' + items.map(word => word.id).join('.')}))
}
export function makeBank(entries: PersonalWord[]) {
  const wordById = new Map(words.map(word=>[word.id,word]))
  const byEntry = new Map<string,Word>()
  const pending = [...entries].sort((a,b)=>Number(a.collection === 'oxford-3000')-Number(b.collection === 'oxford-3000'))
  const groups = {old:[] as {word:Word;frequency:number}[],added:[] as {word:Word;frequency:number}[]}
  for (const entry of pending) {
    const possible = entry.existingWordId && wordById.get(entry.existingWordId)
    const existing = possible && possible.en.toLowerCase() === entry.en.toLowerCase()
      && entry.tags.some(tag=>posLabels[tag.pos] === possible.pos) ? possible : undefined
    const card = existing ?? personalStudyWord(entry)
    if (!card) continue
    const word = (entry.verb && !card.verb) || entry.verbNote
      ? {...card, verb:card.verb ?? entry.verb, verbNote:entry.verbNote} : card
    byEntry.set(personalKey(entry),word)
    if (wordById.has(word.id)) {wordById.set(word.id,word); continue}
    wordById.set(word.id,word)
    groups[entry.collection === 'oxford-3000' ? 'added' : 'old'].push({word,frequency:entry.study?.frequency ?? 0})
  }
  const ordered = (list: typeof groups.old) => list.sort((a,b)=>a.word.level.localeCompare(b.word.level) || b.frequency-a.frequency || a.word.id.localeCompare(b.word.id)).map(item=>item.word)
  const old = ordered(groups.old), added = ordered(groups.added)
  const base = wordSections.map((items,i)=>({items,id:'wsec-'+(i+1)}))
  const oldSections = grouped(old)
  const sections = [...base,...oldSections,...grouped(added)]
  return {
    words:[...words,...old,...added].map(word=>wordById.get(word.id)!), sections, wordById, byEntry,
    firstOxford:old.length ? base.length : -1,
    firstOxford3000:added.length ? base.length + oldSections.length : -1,
    readyFromList:byEntry.size, listSize:entries.length,
  }
}
