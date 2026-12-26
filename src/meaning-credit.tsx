import { Listen } from './listen'
import { language, bulgarian } from './language'
import type { ExampleCredit, Word } from './types'
export function SentenceCredit({credit}: {credit?: ExampleCredit}) {
  if (!credit) return null
  return <small className="sentence-source">Tatoeba · <a href={'https://tatoeba.org/en/sentences/show/'+credit.enId} target="_blank" rel="noreferrer">{credit.enAuthor} ({language.toUpperCase()})</a> · <a href={'https://tatoeba.org/en/sentences/show/'+credit.trId} target="_blank" rel="noreferrer">{credit.trAuthor} (TR)</a> · <a href="https://creativecommons.org/licenses/by/2.0/fr/" target="_blank" rel="noreferrer">CC BY 2.0 FR</a>{credit.indirect && " · Ortak İngilizce çeviriyle eşleştirildi"}</small>
}
export function WordExample({word}: {word:Word}) {
  if (!word.enExample) return null
  return <div className="example"><strong lang={language}>{word.enExample}</strong><span>{word.trExample}</span>{language!=='en' && <Listen text={word.enExample}/>}{language==='en' && word.note && <small>{word.note}</small>}<SentenceCredit credit={word.exampleCredit}/></div>
}
export function WordForms({word}: {word:Word}) {
  if(word.conjugations)return <><h2>Fiil çekimleri</h2>{word.conjugations.map((forms,i)=><div className="example" key={i}><strong>{(bulgarian?['Şimdiki zaman biçimi','Geçmiş zaman · имперфект','Gelecek zaman']:['Présent','Imparfait','Futur simple'])[i]}</strong><span lang={language}>{forms.map((form,j)=>form==='NA'?'—':((bulgarian?['аз','ти','той / тя / то','ние','вие','те']:['je','tu','il / elle','nous','vous','ils / elles'])[j]+' '+form).replace(/^je ([aeiouéèêâîôû])/,'j’$1')).join(' · ')}</span>{word.samples?.[i] && <><b lang={language}>{word.samples[i]}</b><Listen text={word.samples[i]}/></>}</div>)}</>
  if (!word.verb && !word.verbNote) return null
  return <><h2>Fiil biçimleri</h2>{word.verb && <><p lang={language}>V1 {word.verb.v1} · V2 {word.verb.v2} · V3 {word.verb.v3}</p><small>{word.verb.irregular ? 'Düzensiz fiil' : 'Düzenli fiil'}</small></>}{word.verbNote && <p>{word.verbNote}</p>}</>
}
export function MeaningCredit({word}: {word:Word}) {
  const source = word.meaningSource
  if (!source || source === 'original') return null
  if(source==="bg-dictionary")return <a href="/icerik-kaynaklari.txt" target="_blank" rel="noreferrer" className="text-button">Bulgarca sözlük ve örnek kaynakları</a>
  if(source==="fr-dictionary")return <a href="/icerik-kaynaklari.txt" target="_blank" rel="noreferrer" className="text-button">Fransızca sözlük ve örnek kaynakları</a>
  const path = encodeURIComponent(word.en)
  const href = source === 'freedict' ? 'https://freedict.org/downloads/'
    : source === 'wiktionary' ? 'https://tr.wiktionary.org/wiki/'+path : 'https://en.wiktionary.org/wiki/'+path+'#English'
  return <a className="text-button" href={href} target="_blank" rel="noreferrer">Türkçe karşılık kaynağı · {source === 'freedict' ? 'FreeDict' : 'Vikisözlük'}</a>
}
