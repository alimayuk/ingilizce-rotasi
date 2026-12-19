import { Listen } from './listen'
import { french, language } from './language'
import type { ExampleCredit, Word } from './types'
export function SentenceCredit({credit}: {credit?: ExampleCredit}) {
  if (!credit) return null
  return <small className="sentence-source">Tatoeba · <a href={'https://tatoeba.org/en/sentences/show/'+credit.enId} target="_blank" rel="noreferrer">{credit.enAuthor} (EN)</a> · <a href={'https://tatoeba.org/en/sentences/show/'+credit.trId} target="_blank" rel="noreferrer">{credit.trAuthor} (TR)</a> · <a href="https://creativecommons.org/licenses/by/2.0/fr/" target="_blank" rel="noreferrer">CC BY 2.0 FR</a></small>
}
export function WordExample({word}: {word:Word}) {
  if (!word.enExample) return null
  return <div className="example"><strong lang={language}>{word.enExample}</strong><span>{word.trExample}</span>{french && <Listen text={word.enExample}/>}{!french && word.note && <small>{word.note}</small>}<SentenceCredit credit={word.exampleCredit}/></div>
}
export function WordForms({word}: {word:Word}) {
  if (!word.verb && !word.verbNote) return null
  return <><h2>Fiil biçimleri</h2>{word.verb && <><p lang={language}>V1 {word.verb.v1} · V2 {word.verb.v2} · V3 {word.verb.v3}</p><small>{word.verb.irregular ? 'Düzensiz fiil' : 'Düzenli fiil'}</small></>}{word.verbNote && <p>{word.verbNote}</p>}</>
}
export function MeaningCredit({word}: {word:Word}) {
  const source = word.meaningSource
  if (!source || source === 'original') return null
  const path = encodeURIComponent(word.en)
  const href = source === 'freedict' ? 'https://freedict.org/downloads/'
    : source === 'wiktionary' ? 'https://tr.wiktionary.org/wiki/'+path : 'https://en.wiktionary.org/wiki/'+path+'#English'
  return <a className="text-button" href={href} target="_blank" rel="noreferrer">Türkçe karşılık kaynağı · {source === 'freedict' ? 'FreeDict' : 'Vikisözlük'}</a>
}
