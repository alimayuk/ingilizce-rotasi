import { language, languageName } from './language'
import type { Word } from './types'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadPersonalList, storePersonalList } from './persistence'
import { personalKey, readPersonalFile, readPersonalJson, type PersonalWord } from './personal-words'
import { makeBank } from './study-bank'
const localSources = import.meta.env.DEV ? import.meta.glob<unknown>('../personal/*.local.json',{import:'default'}) : {}
async function loadPrepared() {
  const localSource = Object.values(localSources)[0]
  if (localSource) return readPersonalJson(await localSource())
  if (!['127.0.0.1','localhost','[::1]'].includes(window.location.hostname)) return []
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(),10_000)
  try {
    const response = await fetch('/__personal-vocabulary.json', { cache:'no-store', signal:controller.signal })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return []
    return readPersonalJson(await response.json())
  } finally { window.clearTimeout(timer) }
}
function enrich(entries: PersonalWord[], prepared: PersonalWord[]) {
  const byId = new Map(prepared.map(entry=>[personalKey(entry),entry]))
  return entries.map(entry => {
    const known = byId.get(personalKey(entry))
    return {...entry,study:entry.study ?? known?.study,existingWordId:entry.existingWordId ?? known?.existingWordId,
      example:entry.example ?? known?.example, verb:entry.verb ?? known?.verb, verbNote:entry.verbNote ?? known?.verbNote}
  })
}
function usePersonal(scope: string) {
  const [entries,setEntries] = useState<PersonalWord[]>([])
  const [prepared,setPrepared] = useState<PersonalWord[]>([])
  const [courseWords,setCourseWords]=useState<Word[]>([])
  const [loading,setLoading] = useState(true)
  const [loadError,setLoadError] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      try {
        if(language!=="en"){
          const words=language==='bg' ? (await import('./bulgarian')).words : (await import('./french')).frenchWords
          if(active)setCourseWords(words)
          return
        }
        const [source,cache] = await Promise.allSettled([loadPrepared(),loadPersonalList(scope)])
        if (!active) return
        const local = source.status === 'fulfilled' ? source.value : []
        const saved = cache.status === 'fulfilled' ? cache.value ?? [] : []
        const next = [...new Map([...saved,...enrich(local,saved)].map(entry=>[personalKey(entry),entry])).values()]
        setPrepared(local)
        setEntries(next)
        if (source.status === 'rejected' && !saved.length) setLoadError('Kişisel liste yüklenemedi. Çevrimiçiyken yenileyebilir veya Oxford listeleri sekmesinden içe aktarabilirsin.')
        if (local.length && JSON.stringify(next) !== JSON.stringify(saved)) await storePersonalList(scope,next)
      } catch { if (active) setLoadError('Kişisel kelime listesi açılamadı. Listeyi yeniden içe aktarabilirsin.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  },[scope])
  const importList = async (file: File) => {
    if (file.size > 4_000_000) throw new Error('Kelime listesi 4 MB sınırını aşıyor.')
    const incoming = readPersonalFile(await file.text(),file.name.toLowerCase().endsWith('.json') ? 'json' : 'text')
    const next = [...new Map([...entries,...enrich(incoming,[...prepared,...entries])].map(entry=>[personalKey(entry),entry])).values()]
    await storePersonalList(scope,next)
    setEntries(next)
    setLoadError('')
    return incoming.length
  }
  const bank = useMemo(()=>language!=="en" ? makeBank([],courseWords) : makeBank(entries),[entries,courseWords])
  return {entries,bank,loading,loadError,importList}
}
const CatalogContext = createContext<ReturnType<typeof usePersonal> | null>(null)
export function StudyCatalog({scope,children}: {scope:string; children:ReactNode}) {
  const catalog = usePersonal(scope)
  if(language!=="en" && !catalog.loading && !catalog.bank.words.length)return <div className="alert">{languageName} içerik yüklenemedi. <button onClick={()=>location.reload()}>Tekrar dene</button></div>
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>
}
export function useCatalog() {
  const catalog = useContext(CatalogContext)
  if (!catalog) throw new Error('Çalışma kataloğu açılamadı.')
  return catalog
}
