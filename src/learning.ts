import type { EventData, Form, Level, Module, Question, Quiz, Settings, StudyEvent, Word } from './types'
import rows from './data/words.json'
import advanced from './data/advanced-words.json'
import extra from './data/extra-verbs.json'
export const words = [...rows, ...advanced] as Word[]
export const wordById = new Map(words.map(word => [word.id, word]))
export const levels: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1']
export const levelNames = ['Başlangıç', 'Temel', 'Orta', 'Orta üstü', 'İleri']
export const target = 4000
export const libraryTarget = 3000
export const intervals = [1, 3, 7, 15, 30, 60, 90]
export const defaultSettings: Settings = { goal: 10, delay: 550, explain: true, motion: true }
export const moduleNames: Record<Module, string> = {
  words: 'Kelime Öğren', verbs: 'Fiiller', grammar: 'Gramer', tenses: 'Zamanlar',
  sentences: 'Cümle Kurma', conversation: 'Günlük Konuşma', review: 'Aralıklı Tekrar',
  mistakes: 'Yanlışlarım', favorites: 'Favoriler',
}
export function chunks<T>(items: T[], size: number) {
  return Array.from({ length: Math.floor(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}
export const wordSections = chunks(words, 10)
const sortVerbs = (group: Word[]) => group.sort((a, b) => Number(b.verb?.irregular) - Number(a.verb?.irregular))
export const verbs = [
  ...sortVerbs([...(rows as Word[]).filter(word => word.verb), ...(extra as Word[])]),
  ...sortVerbs((advanced as Word[]).filter(word => word.verb)),
]
export const verbSections = chunks(verbs, 10)

export function shuffle<T>(values: readonly T[]): T[] {
  const list = [...values]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
const normalizeTR = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('tr-TR')
export function normalizedAnswer(s: string) {
  return s.normalize('NFC').trim().replace(/[.!?]+$/, '').replace(/[‘’ʼ]/g, "'").replace(/\s+([!?])/g,'$1').replace(/\s+/g, ' ').trim().toLowerCase()
}
type ChoiceWord = {word: Word; answer: string; senses: Set<string>}
const choiceIndexes = new WeakMap<Word[], {all: ChoiceWord[]; byPos: Map<string, ChoiceWord[]>}>()
function choicesFor(bank: Word[]) {
  const cached = choiceIndexes.get(bank)
  if (cached) return cached
  const byPos = new Map<string, ChoiceWord[]>()
  const all = bank.map(word => {
    const choice = {word, answer:normalizeTR(word.tr), senses:new Set([word.tr,...word.alternatives,...(word.excluded ?? [])].map(normalizeTR))}
    const group = byPos.get(word.pos)
    if (group) group.push(choice)
    else byPos.set(word.pos,[choice])
    return choice
  })
  const index = {all,byPos}
  choiceIndexes.set(bank,index)
  return index
}
export function wordQuestion(word: Word, bank = words): Question {
  const senses = new Set([word.tr, ...word.alternatives, ...(word.excluded ?? [])].map(normalizeTR))
  const index = choicesFor(bank)
  const answer = normalizeTR(word.tr), english = word.en.toLowerCase()
  const options = new Map([[answer,word.tr]])
  const addFrom = (pool: ChoiceWord[]) => {
    for (const item of shuffle(pool)) {
      if (item.word.en.toLowerCase() === english || senses.has(item.answer) || item.senses.has(answer)
        || item.word.alternatives.some(alt=>senses.has(normalizeTR(alt)))) continue
      options.set(item.answer,item.word.tr)
      if (options.size === 5) break
    }
  }
  addFrom(index.byPos.get(word.pos) ?? [])
  if (options.size < 5) addFrom(index.all)
  if (options.size < 5 && bank !== words) addFrom(choicesFor(words).all)
  return { id: word.id, wordId: word.id, prompt: word.id.startsWith('fr-') ? word.note ?? word.en : word.en, context: word.enExample || [word.pos,word.sense].filter(Boolean).join(' · '), exampleCredit:word.exampleCredit, correct: word.tr, options: [...options.values()], language: word.id.startsWith('bg-') ? 'bg' : word.id.startsWith('fr-') ? 'fr' : 'en',
    explanation: word.en + ' · ' + [word.tr, ...word.alternatives].join(', ') + (word.enExample ? '\n' + word.enExample + '\n' + word.trExample : '') }
}
const formNames = { v1: 'V1', v2: 'V2', v3: 'V3' }
const verbContexts: Record<string, [Form, string, string]> = {
  go: ['v2', 'We ___ home early yesterday.', 'Yesterday, tamamlanmış geçmiş için V2 gerektirir.'],
  eat: ['v3', 'I have already ___ lunch.', 'Have ile tamamlanmış eylem anlatılırken V3 kullanılır.'],
  see: ['v3', 'Have you ever ___ snow?', 'Have ile deneyim sorusunda V3 kullanılır.'],
  write: ['v2', 'She ___ a letter last night.', 'Last night, bitmiş bir geçmiş zamanı gösterir.'],
  drink: ['v1', 'You should ___ more water.', 'Should sonrasında fiil yalın hâldedir.'],
  take: ['v3', 'She has ___ the wrong bus.', 'Has sonrasında V3 kullanılır.'],
  bring: ['v1', 'Can you ___ your notebook?', 'Can sonrasında fiil yalın hâldedir.'],
  begin: ['v2', 'The film ___ ten minutes ago.', 'Ago ile belirli bir geçmiş zaman anlatılır.'],
  leave: ['v3', 'The train has already ___.', 'Has + V3, sonucu şimdi geçerli olan bir olayı anlatır.'],
  improve: ['v2', 'My English ___ last year.', 'Last year ile geçmişteki değişim anlatılıyor.'],
}
export function verbQuestions(section: Word[]): Question[] {
  return section.map((word, index) => {
    const verb = word.verb!
    const variant = index % 6
    const natural = verbContexts[word.en]
    const [given, form]: [Form, Form] = variant === 0 ? ['v1', 'v2']
      : variant === 1 ? ['v1', 'v3'] : variant === 2 ? ['v2', 'v1'] : variant === 3 ? ['v3', 'v2']
        : ['v1', variant === 5 && natural ? natural[0] : 'v1']
    const context = variant === 5 && (natural ?? ['v1', 'I want to ___.', 'Want to yapısından sonra V1 gelir.'])
    const prompt = context ? context[1] : variant === 4 ? '“' + word.tr + '” anlamındaki fiilin V1 hâli hangisi?'
      : '“' + verb[given] + '” (' + word.tr + ') için ' + formNames[form] + ' hangisi?'
    const equivalents = new Set(verb[form].split(' / '))
    const forms = variant === 4 ? verbs.filter(other => other.id !== word.id && ![other.tr, ...other.alternatives].some(s => [word.tr, ...word.alternatives].includes(s))).map(other => other.en)
      : [...Object.values(verb).filter((s): s is string => typeof s === 'string'), ...shuffle(verbs).map(v => v.verb![form])]
    const options = [...new Set(forms)].filter(s => !s.split(' / ').some(f => equivalents.has(f))).slice(0, 4)
    return { id: 'v-' + word.en + '-' + variant, prompt, context: context ? 'Fiilin anlamı: ' + word.tr : undefined, correct: verb[form], options: [verb[form], ...options],
      language: context ? 'en' : 'tr', explanation: (context ? context[2] + '\n' : '') + word.tr + ' · ' + [verb.v1, verb.v2, verb.v3].join(' / ') + '\n' + word.enExample + '\n' + word.trExample }
  })
}
function reshuffleQuestions(questions: Question[]) {
  return questions.map(question => ({ ...question, options: question.options && shuffle(question.options), tokens: question.tokens && shuffle(question.tokens) }))
}
export function createQuiz(id: string, module: Module, title: string, questions: Question[], perfect = false): Quiz {
  return { id, module, title, perfect, questions: reshuffleQuestions(questions), index: 0, errors: 0, attemptCorrect: 0, done: false }
}
export function restartAttempt(quiz: Quiz): Quiz {
  return {...quiz, index:0, attemptCorrect:0, done:false, restartAfter:undefined, questions:reshuffleQuestions(quiz.questions)}
}
export function grade(quiz: Quiz, selected: string): Extract<EventData, { type: 'answer' }> {
  const question = quiz.questions[quiz.index]
  const correct = normalizedAnswer(selected) === normalizedAnswer(question.correct)
  const restartRequired = !correct && quiz.perfect
  const index = restartRequired ? quiz.index : quiz.index + 1
  const done = index === quiz.questions.length
  const attemptCorrect = restartRequired ? 0 : quiz.attemptCorrect + Number(correct)
  const errors = quiz.errors + Number(!correct)
  const completion = done && (quiz.perfect || attemptCorrect / quiz.questions.length >= 0.7)
  return { type: 'answer', question, correct, selected, module: quiz.module,
    quiz: { ...quiz, index, done, errors, attemptCorrect, ...(restartRequired && {restartAfter:selected}) },
    learned: completion && quiz.module === 'words' ? quiz.questions.flatMap(q => q.wordId ? [q.wordId] : []) : [],
    ...(completion && { completion: quiz.id }),
  }
}
const localDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Istanbul', year:'numeric', month:'2-digit', day:'2-digit'})
export const dayKey = (ms = Date.now()) => localDay.format(ms)
export const shiftDay = (day: string, days: number) => {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
export const eventOrder = (a: StudyEvent, b: StudyEvent) => a.at - b.at || a.id.localeCompare(b.id)
export function mergeEvents(left: StudyEvent[], right: StudyEvent[]) {
  return [...new Map([...left, ...right].map(e => [e.id, e])).values()].sort(eventOrder)
}
type WordProgress = { introduced?: string; stage: number; due?: string; correct: number; wrong: number }
type AnswerProgress = { question: Question; module: Module; correct: number; wrong: number; lastWrong?: number }
type Daily = { seconds: number; correct: number; wrong: number; learned: number; mastered: number }
function emptyProgress(): WordProgress { return { stage: 0, correct: 0, wrong: 0 } }
function emptyDaily(): Daily { return { seconds: 0, correct: 0, wrong: 0, learned: 0, mastered: 0 } }
export function derive(events: StudyEvent[], today = dayKey()) {
  let quiz: Quiz | null = null
  let lastTitle = ''
  let settings = { ...defaultSettings }
  const completed = new Set<string>(), favorites = new Set<string>(), days = new Set<string>()
  const wordCompletions = new Map<string,Quiz>()
  const byWord = new Map<string, WordProgress>(), answers = new Map<string, AnswerProgress>(), daily = new Map<string, Daily>()
  let right = 0, wrong = 0
  const learning = {right:0, wrong:0}, review = {right:0, wrong:0}
  const recent = events.slice(events.findLastIndex(event => event.type === 'reset') + 1)
  for (const event of recent) {
    if (event.type === 'session') { quiz = event.quiz; if (quiz) lastTitle = quiz.title }
    if (event.type === 'favorite') { if (event.value) favorites.add(event.wordId); else favorites.delete(event.wordId) }
    if (event.type === 'settings') settings = { ...settings, ...event.patch }
    if (event.type !== 'answer' && event.type !== 'time') continue
    const day = dayKey(event.recordedAt ?? event.at)
    const counters = daily.get(day) ?? emptyDaily()
    daily.set(day, counters)
    days.add(day)
    if (event.type === 'time') { counters.seconds += event.seconds; continue }
    if (event.source !== 'puzzle') {
      quiz = event.quiz
      lastTitle = quiz.title
    }
    if (event.correct) { right++; counters.correct++ } else { wrong++; counters.wrong++ }
    const accuracy = event.module === 'words' ? learning : event.module === 'review' ? review : null
    if (accuracy) accuracy[event.correct ? 'right' : 'wrong']++
    const question = event.question
    const record = answers.get(question.id) ?? { question, module: event.module, correct: 0, wrong: 0 }
    if (event.correct) record.correct++
    else { record.wrong++; record.lastWrong = Math.max(record.lastWrong ?? 0, event.recordedAt ?? event.at) }
    answers.set(question.id, record)
    if (question.wordId) {
      const progress = byWord.get(question.wordId) ?? emptyProgress()
      if (event.correct) progress.correct++; else progress.wrong++
      if (event.module === 'review' && progress.due && progress.due <= day) {
        if (event.correct && progress.stage === intervals.length - 1) counters.mastered++
        progress.stage = event.correct ? Math.min(intervals.length, progress.stage + 1) : 0
        progress.due = shiftDay(day, intervals[Math.min(progress.stage, intervals.length - 1)])
      }
      byWord.set(question.wordId, progress)
    }
    if (event.completion) {
      completed.add(event.completion)
      if (event.module === 'words') wordCompletions.set(event.completion,event.quiz)
    }
    for (const id of event.learned) {
      const progress = byWord.get(id) ?? emptyProgress()
      if (!progress.introduced) {
        progress.introduced = day
        progress.due = shiftDay(day, 1)
        counters.learned++
      }
      byWord.set(id, progress)
    }
  }
  const started = [...byWord.values()].filter(word => word.introduced).length
  const learned = [...byWord.values()].filter(word => word.stage >= intervals.length).length
  const due = [...byWord].filter(([, word]) => word.due && word.due <= today).map(([id]) => id)
  const mistakes = [...answers.values()].filter(answer => answer.wrong > 0).sort((a, b) => b.wrong - a.wrong || (b.lastWrong ?? 0) - (a.lastWrong ?? 0))
  let longest = 0, running = 0, previous = ''
  for (const day of [...days].sort()) {
    running = previous && shiftDay(previous, 1) === day ? running + 1 : 1
    longest = Math.max(longest, running)
    previous = day
  }
  let streak = 0, cursor = days.has(today) ? today : shiftDay(today, -1)
  while (days.has(cursor)) { streak++; cursor = shiftDay(cursor, -1) }
  return { quiz, lastTitle, settings, completed, wordCompletions, favorites, byWord, daily, right, wrong, learning, review, started, learned, due, mistakes, streak, longest, today: daily.get(today) ?? emptyDaily() }
}
export type Progress = ReturnType<typeof derive>
export function wordStatus(progress: WordProgress | undefined, today = dayKey()) {
  if (!progress) return 'Henüz öğrenilmedi'
  if (progress.due && progress.due <= today) return 'Tekrar gerekiyor'
  if (progress.stage >= intervals.length) return 'Öğrenildi'
  if (progress.stage >= 3) return 'Pekiştirildi'
  return progress.introduced || progress.correct ? 'Öğreniliyor' : 'Henüz öğrenilmedi'
}
