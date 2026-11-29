import grammarData from './data/grammar.json'
import grammarExpanded from './data/grammar-expanded.json'
import tenseData from './data/tenses.json'
import sentenceData from './data/sentences.json'
import conversationData from './data/conversation.json'
import type { Lesson, Question } from './types'
import { shuffle } from './learning'
import { searchText } from './search'
export const grammar = [...grammarData, ...grammarExpanded] as Lesson[]
export const tenses = tenseData as Lesson[]
export const lessonGroup = (lesson: Lesson) => lesson.group ?? (lesson.id.startsWith('t-') ? 'Zamanlar' : 'Temel yapılar')
const lessonIndex = new Map([...grammar,...tenses].map(lesson => [
  lesson.id,searchText([lesson.title,lesson.keywords,lessonGroup(lesson),lesson.summary,lesson.id].join(' ')),
]))
export function findLessons(kind: 'grammar'|'tenses', query: string, category = '') {
  const terms = searchText(query).split(' ').filter(Boolean)
  const list = kind === 'tenses' ? tenses : terms.length || category === 'Zamanlar' ? [...grammar,...tenses] : grammar
  return list.filter(lesson => (!category || lessonGroup(lesson) === category)
    && terms.every(term => term === 'tense' || lessonIndex.get(lesson.id)!.includes(term)))
}
export const sentences = sentenceData as { id: string; title: string; summary: string; questions: Question[] }[]
export const conversation = conversationData
export type Category = (typeof conversation)[number]
export function conversationQuestions(category: Category): Question[] {
  return category.phrases.map((phrase, i) => {
    const alternatives = shuffle([...new Set(conversation.filter(c => c.id !== category.id).flatMap(c => c.phrases.map(p => p.tr)))].filter(text=>text!==phrase.tr))
    return { id: category.id + '-' + i, prompt: phrase.en, correct: phrase.tr, options: [phrase.tr, ...alternatives.slice(0,4)], language: 'en', explanation: phrase.note + '\n' + phrase.en + '\n' + phrase.tr }
  })
}
