import { levels, words } from './learning'
import frequencies from './data/word-frequencies.json'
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
const curatedFrequency: Record<string,number> = frequencies.scores
type RouteSection = {id:string; items:Word[]; required:Word[]; level:Word['level']}
type IntroducedWords = ReadonlyMap<string,{introduced?:string}>
export function remainingSectionWords(section: RouteSection, byWord: IntroducedWords) {
  return section.required.filter(word=>!byWord.get(word.id)?.introduced)
}
export function wordSectionDone(section: RouteSection, progress: {completed:Set<string>;byWord:Map<string,{introduced?:string}>}) {
  return progress.completed.has(section.id) || section.required.every(word=>progress.byWord.get(word.id)?.introduced)
}
export function wordSectionQuestions(section: RouteSection, progress: {completed:Set<string>;byWord:IntroducedWords}) {
  const remaining = remainingSectionWords(section,progress.byWord)
  if (progress.completed.has(section.id) || !remaining.length) return section.items
  return remaining.length < section.required.length ? remaining : section.items
}
export function makeBank(entries: PersonalWord[], base = words) {
  const wordById = new Map(base.map(word=>[word.id,word]))
  const byEntry = new Map<string,Word>()
  const pending = [...entries].sort((a,b)=>Number(a.collection === 'oxford-3000')-Number(b.collection === 'oxford-3000'))
  const frequency = new Map(base.map((word,i)=>[word.id,base===words ? curatedFrequency[word.en] ?? 0 : base.length-i]))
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
    frequency.set(word.id,entry.study?.frequency ?? 0)
  }
  const sections: RouteSection[] = []
  const orderedWords = levels.flatMap(level=>{
    const group = [...wordById.values()].filter(word=>word.level === level).sort((a,b)=>
      frequency.get(b.id)!-frequency.get(a.id)! || a.id.localeCompare(b.id))
    for (let i=0;i<group.length;i+=10) {
      const required = group.slice(i,i+10)
      const items = [...required,...group.slice(Math.max(0,i-(10-required.length)),i)]
      sections.push({id:'wsec-level-'+level+'-'+items.map(word=>word.id).join('.'),items,required,level})
    }
    return group
  })
  return {
    words:orderedWords, sections, wordById, byEntry,
    readyFromList:byEntry.size, listSize:entries.length,
  }
}
