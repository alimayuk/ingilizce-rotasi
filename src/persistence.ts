import { eventOrder, mergeEvents } from './learning'
import type { EventData, Quiz, Question, StudyEvent } from './types'
import type { PersonalWord } from './personal-words'
const openDb = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('ingilizce-rotasi', 1)
  request.onupgradeneeded = () => {
    const db = request.result
    db.createObjectStore('events', { keyPath: ['scope', 'event.id'] }).createIndex('scope', 'scope')
    db.createObjectStore('cursor')
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
type Row = { scope: string; event: StudyEvent; pending: boolean }
function read<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
function written(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
  })
}
export async function loadLocal(scope: string) {
  const db = await openDb
  const transaction = db.transaction(['events', 'cursor'])
  const [rows, cursor] = await Promise.all([
    read<Row[]>(transaction.objectStore('events').index('scope').getAll(scope)),
    read<number | undefined>(transaction.objectStore('cursor').get(scope)),
  ])
  return {
    cursor: cursor ?? 0,
    events: rows.map(row => row.event).sort(eventOrder),
    pending: rows.filter(row => row.pending).map(row => row.event).sort(eventOrder),
  }
}
export async function storeLocal(scope: string, events: StudyEvent[], pending: boolean) {
  const db = await openDb
  const transaction = db.transaction('events', 'readwrite')
  const finish = written(transaction)
  const store = transaction.objectStore('events')
  for (const event of events) store.put({ scope, event, pending })
  await finish
}
export async function storeRemote(scope: string, events: StudyEvent[], ack: StudyEvent[], cursor: number) {
  const db = await openDb
  const transaction = db.transaction(['events', 'cursor'], 'readwrite')
  const finish = written(transaction)
  const store = transaction.objectStore('events')
  const marker = transaction.objectStore('cursor')
  marker.get(scope).onsuccess = e => {
    const current = (e.target as IDBRequest<number | undefined>).result ?? 0
    marker.put(Math.max(current, cursor), scope)
  }
  for (const event of mergeEvents(ack, events)) store.put({ scope, event, pending: false })
  await finish
}
export async function loadPersonalList(scope: string) {
  const db = await openDb
  return read<PersonalWord[] | undefined>(db.transaction('cursor').objectStore('cursor').get(['personal-words',scope]))
}
export async function storePersonalList(scope: string, entries: PersonalWord[]) {
  const db = await openDb
  const transaction = db.transaction('cursor','readwrite')
  const finish = written(transaction)
  transaction.objectStore('cursor').put(entries,['personal-words',scope])
  await finish
}
export function newEvent(data: EventData, lastAt: number = 0): StudyEvent {
  return { ...data, id: crypto.randomUUID(), at: Math.max(Date.now(), lastAt + 1) }
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const str = (v: unknown): v is string => typeof v === 'string'
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(str)
const bool = (v: unknown) => typeof v === 'boolean'
const int = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
const moduleNames = ['words','verbs','grammar','tenses','sentences','conversation','review','mistakes','favorites']
const mod = (v: unknown) => str(v) && moduleNames.includes(v)
function question(value: unknown): value is Question {
  return object(value) && str(value.id) && str(value.prompt) && str(value.correct) && str(value.explanation)
    && (value.wordId === undefined || str(value.wordId))
    && (value.context === undefined || str(value.context))
    && (value.language === undefined || ['en','tr','fr','bg'].includes(value.language as string))
    && (value.options === undefined || (strings(value.options) && value.options.length === 5 && new Set(value.options).size === 5 && value.options.includes(value.correct)))
    && (value.tokens === undefined || (strings(value.tokens) && value.tokens.length > 0))
    && (value.input === undefined || bool(value.input))
    && (Number(!!value.options) + Number(!!value.tokens) + Number(value.input === true) === 1)
}
function quiz(value: unknown): value is Quiz {
  if (!object(value) || !str(value.id) || !str(value.title) || !mod(value.module)
    || !bool(value.perfect) || !bool(value.done) || !Array.isArray(value.questions) || !value.questions.length
    || !value.questions.every(question) || !int(value.index, 0, value.questions.length)
    || !int(value.errors, 0, Number.MAX_SAFE_INTEGER) || !int(value.attemptCorrect, 0, value.questions.length)) return false
  if (value.restartAfter !== undefined && (!str(value.restartAfter) || !value.perfect || value.done)) return false
  return value.done ? value.index === value.questions.length : (value.index as number) < value.questions.length
}
export function isEvent(value: unknown): value is StudyEvent {
  if (!object(value) || !str(value.id) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)
    || !int(value.at, 1, Date.now() + 86400000) || (value.recordedAt !== undefined && !int(value.recordedAt, 1, value.at as number))) return false
  if (value.track !== undefined && value.track !== 'en' && value.track !== 'fr' && value.track !== 'bg') return false
  switch (value.type) {
    case 'session': return value.quiz === null || quiz(value.quiz)
    case 'answer': return question(value.question) && bool(value.correct) && str(value.selected) && mod(value.module)
      && (value.source === undefined || value.source === 'puzzle')
      && quiz(value.quiz) && strings(value.learned) && (value.completion === undefined || str(value.completion))
    case 'favorite': return str(value.wordId) && bool(value.value)
    case 'time': return int(value.seconds, 1, 300)
    case 'reset': return true
    case 'settings': return object(value.patch) && Object.entries(value.patch).every(([key, val]) =>
      key === 'goal' ? int(val, 1, 4000) : key === 'delay' ? int(val, 150, 3000) :
        (key === 'explain' || key === 'motion') && bool(val))
    default: return false
  }
}
export function readBackup(raw: string): StudyEvent[] {
  const file: unknown = JSON.parse(raw)
  if (!object(file) || file.version !== 1 || !Array.isArray(file.events) || !file.events.every(isEvent)) {
    throw new Error('Bu dosya geçerli bir İngilizce Rotası yedeği değil.')
  }
  return mergeEvents([], file.events)
}

async function rebasedId(resetId: string, previousId: string) {
  const bytes = new TextEncoder().encode(resetId + ':' + previousId)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0,16)
  hash[6] = (hash[6] & 0x0f) | 0x50
  hash[8] = (hash[8] & 0x3f) | 0x80
  const id = Array.from(hash, byte => byte.toString(16).padStart(2,'0')).join('')
  return [id.slice(0,8), id.slice(8,12), id.slice(12,16), id.slice(16,20), id.slice(20)].join('-')
}
export async function restoreBackup(existing: StudyEvent[], incoming: StudyEvent[]) {
  const reset = existing.findLast(event => event.type === 'reset')
  const known = new Set(existing.map(event => event.id))
  let clock = Math.max(Date.now(), existing.at(-1)?.at ?? 0, incoming.at(-1)?.at ?? 0)
  const additions: StudyEvent[] = []
  for (const event of incoming.slice(incoming.findLastIndex(item => item.type === 'reset') + 1)) {
    const id = reset && eventOrder(event,reset) <= 0 ? await rebasedId(reset.id,event.id) : event.id
    if (known.has(id)) continue
    const current: StudyEvent = id === event.id ? event : {...event, id, at: ++clock, recordedAt: event.recordedAt ?? event.at}
    additions.push(current)
    known.add(id)
  }
  return additions.sort(eventOrder)
}
