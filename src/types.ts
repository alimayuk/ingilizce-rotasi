export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
export type Form = 'v1' | 'v2' | 'v3'
export type Verb = Record<Form, string> & { irregular: boolean }
export interface ExampleCredit {
  indirect?: boolean
  enId: number
  trId: number
  enAuthor: string
  trAuthor: string
}
export interface BilingualExample { en: string; tr: string; credit?: ExampleCredit }
export interface Word {
  id: string
  en: string
  tr: string
  alternatives: string[]
  pos: string
  level: Level
  enExample: string
  trExample: string
  exampleCredit?: ExampleCredit
  conjugations?: string[][]
  verbNote?: string
  note?: string
  verb?: Verb
  samples?: string[]
  excluded?: string[]
  sense?: string
  meaningSource?: string
}
export interface Question {
  id: string
  prompt: string
  context?: string
  exampleCredit?: ExampleCredit
  correct: string
  options?: string[]
  tokens?: string[]
  input?: boolean
  explanation: string
  wordId?: string
  language?: 'en' | 'tr' | 'fr' | 'bg'
}
export interface Lesson {
  group?: string
  keywords?: string
  passage?: string
  id: string
  title: string
  summary: string
  usage: string
  avoid: string
  compare: string
  mistake: string
  examples: { en: string; tr: string; note?: string }[]
  patterns?: Record<string, string>
  questions: Question[]
}
export type Module = 'words' | 'verbs' | 'grammar' | 'tenses' | 'sentences' | 'conversation' | 'review' | 'mistakes' | 'favorites'
export interface Quiz {
  id: string
  module: Module
  title: string
  perfect: boolean
  questions: Question[]
  index: number
  errors: number
  attemptCorrect: number
  restartAfter?: string
  done: boolean
}
export interface Settings { goal: number; delay: number; explain: boolean; motion: boolean }
export type EventData =
  | { type: 'session'; quiz: Quiz | null }
  | { type: 'answer'; question: Question; correct: boolean; selected: string; module: Module; quiz: Quiz; learned: string[]; completion?: string; source?: 'puzzle' }
  | { type: 'favorite'; wordId: string; value: boolean }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'time'; seconds: number }
  | { type: 'reset' }
export type StudyEvent = EventData & { track?: 'fr'|'en'|'bg'; id: string; at: number; recordedAt?: number }
