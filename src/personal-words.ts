import type { BilingualExample, Verb } from './types'

export const posLabels = {
  n: 'isim', v: 'fiil', adj: 'sıfat', adv: 'zarf', prep: 'edat', pron: 'zamir', conj: 'bağlaç', number: 'sayı', det: 'belirleyici', exclam: 'ünlem', article: 'tanımlık', modal: 'yardımcı fiil', marker: 'mastar işaretçisi',
} as const
type Pos = keyof typeof posLabels
export type PersonalLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export interface PersonalTag { pos: Pos; level: PersonalLevel }
export interface PersonalStudy {
  pos: Pos
  tr: string
  alternatives: string[]
  excluded: string[]
  origin: 'original' | 'wiktionary' | 'enwik' | 'freedict'
  frequency: number
}
export interface PersonalWord {
  id: string; en: string; sense?: string; homograph?: string; tags: PersonalTag[]
  study?: PersonalStudy; collection?: 'oxford-3000'; existingWordId?: string
  example?: BilingualExample; verb?: Verb; verbNote?: string
}

export const personalKey = (entry: PersonalWord) => (entry.collection ?? 'oxford-5000') + ':' + entry.id
const caseEntries = new Set(['IT','May','March'])
const collectionId = (id: string, en: string, collection: PersonalWord['collection']) =>
  collection === 'oxford-3000' && caseEntries.has(en) ? id + '-proper' : id
const head = /^([a-z]+(?:(?:[-’' ]|, +)[a-z]+)*?)([1-9])?(?: +\(([^()]+)\))? +((?:(?:n|noun|v|adj|adv|prep|pron|conj|det|exclam)\.|(?:modal|auxiliary) v\.|number\b|(?:in)?definite article\b).*)$/i
const term = /^[a-z]+(?:(?:[-’' ]|, +)[a-z]+)*$/i
const levelPattern = /^[ABC][12]$/
function slug(en: string, sense?: string, homograph?: string) {
  return [en, homograph, sense].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
}
function parseTags(raw: string) {
  const text = raw.replace(/(?:in)?definite article/g,'article.').replace(/(?:modal|auxiliary) v\./g,'modal.').replace(/noun\./g,'n.').replace(/infinitive marker/g,'marker.')
  const tags: PersonalTag[] = []
  let pending: Pos[] = []
  for (const token of text.split(/[\s,/]+/).filter(Boolean)) {
    if (levelPattern.test(token)) {
      if (!pending.length) return []
      for (const pos of pending) tags.push({ pos, level: token as PersonalLevel })
      pending = []
    } else if (token === 'number') {
      pending.push('number')
    } else {
      const key = token.slice(0,-1)
      if (!token.endsWith('.') || !Object.hasOwn(posLabels,key)) return []
      pending.push(key as Pos)
    }
  }
  return pending.length ? [] : tags
}
function parseEntry(line: string): PersonalWord | null {
  const match = head.exec(line)
  if (!match) return null
  const [,en,homograph,sense,tail] = match
  const tags = parseTags(tail)
  return tags.length ? { id: slug(en, sense, homograph), en, ...(sense && {sense}), ...(homograph && {homograph}), tags } : null
}
function unique(rows: PersonalWord[]) {
  const index = new Map<string, PersonalWord>()
  for (const word of rows) {
    const key = personalKey(word)
    const previous = index.get(key)
    if (!previous) index.set(key, word)
    else {
      const tags = [...new Map([...previous.tags,...word.tags].map(tag => [tag.pos + '-' + tag.level, tag])).values()]
      index.set(key, {...previous, tags})
    }
  }
  return [...index.values()]
}
export function parsePersonalText(raw: string) {
  const entries: PersonalWord[] = []
  const collection = raw.includes('The Oxford 3000') ? 'oxford-3000' : undefined
  let pending = ''
  const unknown: string[] = []
  for (const source of raw.split(/\r?\n/)) {
    const line = source.trim().replace(/[™\u00ad]/g, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, s => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(s)))
    if (!line || line.startsWith('©') || /^The Oxford (3000|5000)$/.test(line) || /^The Oxford 3000 is the list/.test(line)
      || /^The Oxford 5000 is an expanded/.test(line) || /^3000, it includes an additional/.test(line) || /^\d+$/.test(line)) continue
    // PDF text extraction can place the next type, the level or the homograph index on a new line.
    const joined = pending ? pending + (/^[,/]|^\d +/.test(line) ? '' : ' ') + line : line
    const parsed = parseEntry(joined)
    if (parsed && /[ABC][12]$/.test(joined)) {
      const tagged = collection === 'oxford-3000' && parsed.en === 'used to' && parsed.tags[0].pos === 'adj'
        ? {...parsed,id:parsed.id+'-familiar-with-something',sense:'familiar with something'} : parsed
      entries.push({...tagged,id:collectionId(tagged.id,tagged.en,collection),collection})
      pending = ''
    } else if (!/[ABC][12]$/.test(joined) && (!pending || /^[,/]/.test(line))) {
      pending = joined
    } else {
      unknown.push(joined)
      pending = ''
    }
  }
  if (pending) unknown.push(pending)
  if (!entries.length) throw new Error('Dosyada kelime girdisi bulunamadı.')
  if (unknown.length) throw new Error(unknown.length + ' satır okunamadı. İlk satır · ' + unknown[0])
  return unique(entries)
}
function object(value: unknown): value is Record<string,unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
const shortText = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max
const sentenceId = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0
function readExample(value: unknown): BilingualExample {
  if (!object(value) || !shortText(value.en,500) || !shortText(value.tr,500)) throw new Error('Örnek cümle veya çevirisi eksik.')
  const c = value.credit
  if (c === undefined) return {en:value.en, tr:value.tr}
  if (!object(c) || !sentenceId(c.enId) || !sentenceId(c.trId) || !shortText(c.enAuthor,100) || !shortText(c.trAuthor,100)) throw new Error('Örnek cümlenin kaynak bilgisi geçersiz.')
  return {en:value.en, tr:value.tr, credit:{enId:c.enId,trId:c.trId,enAuthor:c.enAuthor,trAuthor:c.trAuthor}}
}
function readVerb(value: unknown): Verb {
  if (!object(value) || !shortText(value.v1,100) || !shortText(value.v2,100) || !shortText(value.v3,100) || typeof value.irregular !== 'boolean') throw new Error('Fiilin V1, V2 veya V3 biçimi geçersiz.')
  return {v1:value.v1, v2:value.v2, v3:value.v3, irregular:value.irregular}
}
function readStudy(value: unknown, tags: PersonalTag[]): PersonalStudy {
  const meanings = (items: unknown): items is string[] => Array.isArray(items) && items.length <= 30
    && items.every(item => typeof item === 'string' && item.trim() && item.length <= 160)
  if (!object(value) || !tags.some(tag=>tag.pos===value.pos) || typeof value.tr !== 'string' || !value.tr.trim()
    || value.tr.length > 160 || !meanings(value.alternatives) || !meanings(value.excluded)
    || !['original','wiktionary','enwik','freedict'].includes(String(value.origin))
    || typeof value.frequency !== 'number' || !Number.isFinite(value.frequency)) {
    throw new Error('Türkçe çalışma kartının bilgileri geçersiz.')
  }
  return {pos:value.pos as Pos, tr:value.tr, alternatives:value.alternatives, excluded:value.excluded,
    origin:value.origin as PersonalStudy['origin'], frequency:value.frequency}
}
export function readPersonalJson(value: unknown): PersonalWord[] {
  if (!object(value) || value.version !== 1 || !Array.isArray(value.entries) || !value.entries.length || value.entries.length > 10000) throw new Error('Kelime listesi dosyasının biçimi geçersiz.')
  const rows = value.entries.map((item: unknown): PersonalWord => {
    if (!object(item) || typeof item.en !== 'string' || !term.test(item.en) || item.en.length > 100 || !Array.isArray(item.tags) || !item.tags.length
      || (item.sense !== undefined && (typeof item.sense !== 'string' || item.sense.length > 120))
      || (item.homograph !== undefined && (typeof item.homograph !== 'string' || !/^[1-9]$/.test(item.homograph)))) {
      throw new Error('Kelime listesinde geçersiz bir girdi var.')
    }
    const tags = item.tags.map((tag: unknown): PersonalTag => {
      if (!object(tag) || typeof tag.pos !== 'string' || !Object.hasOwn(posLabels,tag.pos) || typeof tag.level !== 'string' || !levelPattern.test(tag.level)) throw new Error('Kelime türü veya seviye etiketi geçersiz.')
      return {pos:tag.pos as Pos, level:tag.level as PersonalLevel}
    })
    const study = item.study === undefined ? undefined : readStudy(item.study,tags)
    if ((item.collection !== undefined && item.collection !== 'oxford-3000') || (item.existingWordId !== undefined &&
      (typeof item.existingWordId !== 'string' || !/^(w|ox)-[a-z0-9-]+$/.test(item.existingWordId)))) throw new Error('Kelime bağlantısı geçersiz.')
    if (item.verbNote !== undefined && !shortText(item.verbNote,400)) throw new Error('Fiilin kullanım notu geçersiz.')
    return {id:collectionId(slug(item.en,item.sense,item.homograph),item.en,item.collection),en:item.en,sense:item.sense,homograph:item.homograph,tags,
      ...(study && {study}),...(item.collection && {collection:item.collection}),...(item.existingWordId && {existingWordId:item.existingWordId}),
      ...(item.example !== undefined && {example:readExample(item.example)}), ...(item.verb !== undefined && {verb:readVerb(item.verb)}),
      ...(item.verbNote && {verbNote:item.verbNote})}
  })
  return unique(rows)
}
export function readPersonalFile(text: string, format: 'text'|'json') {
  if (text.length > 4_000_000) throw new Error('Kelime listesi 4 MB sınırını aşıyor.')
  return format === 'json' ? readPersonalJson(JSON.parse(text.replace(/^\uFEFF/, ''))) : parsePersonalText(text)
}
