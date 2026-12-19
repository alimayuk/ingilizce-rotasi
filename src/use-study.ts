import { language, languageEvents } from './language'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cloud, syncAccount } from './cloud'
import { dayKey, derive, mergeEvents } from './learning'
import { loadLocal, newEvent, restoreBackup, storeLocal } from './persistence'
import type { EventData, StudyEvent } from './types'
import { puzzleMistakeEvents, type puzzleResults } from './puzzle-results'
const lastUserKey = 'ingilizce-rotasi:last-user'
export function useAccount() {
  const [account, setAccount] = useState<string | null | undefined>(cloud ? undefined : 'local')
  useEffect(() => {
    if (!cloud) return
    let active = true
    const stored = localStorage.getItem(lastUserKey)
    if (!navigator.onLine && stored) setAccount(stored)
    const { data } = cloud.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (session) {
        localStorage.setItem(lastUserKey, session.user.id)
        setAccount(session.user.id)
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem(lastUserKey)
        setAccount(null)
      } else if (event === 'INITIAL_SESSION') {
        setAccount(navigator.onLine ? null : stored)
      }
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])
  return account
}
export function useStudy(scope: string) {
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [ready, setReady] = useState(false)
  const [today, setToday] = useState(dayKey)
  const [fault, setFault] = useState('')
  const [status, setStatus] = useState<'local'|'offline'|'syncing'|'synced'|'error'>(cloud ? 'syncing' : 'local')
  const clock = useRef(0)
  const active = useRef(true)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const channel = useRef<BroadcastChannel | null>(null)
  const load = useCallback(async () => {
    const data = await loadLocal(scope)
    if (!active.current) return
    clock.current = Math.max(clock.current, data.events.at(-1)?.at ?? 0)
    setEvents(previous => mergeEvents(previous, data.events))
    setReady(true)
  }, [scope])
  const syncInFlight = useRef(false)
  const syncPending = useRef(false)
  const sync = useCallback(async () => {
    if (!cloud || !active.current) return
    if (syncInFlight.current) { syncPending.current = true; return }
    if (!navigator.onLine) { setStatus('offline'); return }
    syncInFlight.current = true
    setStatus('syncing')
    try {
      do {
        syncPending.current = false
        await syncAccount(scope)
        await load()
      } while (syncPending.current && active.current)
      if (active.current) setStatus('synced')
    } catch {
      if (active.current) setStatus(navigator.onLine ? 'error' : 'offline')
    } finally { syncInFlight.current = false }
  }, [scope, load])
  useEffect(() => {
    active.current = true
    void load().then(sync).catch(() => setFault('Bu tarayıcı ilerleme deposunu açamadı.'))
    const refresh = () => { setToday(dayKey()); void sync() }
    const pause = () => { if (cloud) setStatus('offline') }
    window.addEventListener('online', refresh)
    window.addEventListener('offline', pause)
    window.addEventListener('focus', refresh)
    const poll = window.setInterval(refresh, 45_000)
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('ingilizce-rotasi-' + scope)
      channel.current.onmessage = () => { void load().catch(() => setFault('Kayıtlar yeniden yüklenemedi.')) }
    }
    return () => {
      active.current = false
      channel.current?.close()
      channel.current = null
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', pause)
      window.removeEventListener('focus', refresh)
      window.clearInterval(poll)
    }
  }, [scope, load, sync])
  const enqueue = useCallback((make: () => StudyEvent[] | Promise<StudyEvent[]>) => {
    const task = queue.current.then(async () => {
      const next: StudyEvent[] = (await make()).map(event=>language==='fr' ? {...event,track:language} : event)
      if (!next.length) return
      await storeLocal(scope, next, !!cloud)
      clock.current = Math.max(clock.current, next.at(-1)!.at)
      if (!active.current) return
      setEvents(previous => mergeEvents(previous, next))
      setFault('')
      setToday(dayKey())
      channel.current?.postMessage('update')
      void sync()
    })
    queue.current = task.catch(() => { if (active.current) setFault('İlerleme kaydedilemedi. Tarayıcı depolama alanını kontrol edip tekrar deneyin.') })
    return task
  }, [scope, sync])
  const record = useCallback((data: EventData) => enqueue(() => [newEvent(data, clock.current)]), [enqueue])
  const recordPuzzle = useCallback((attempt: string, results: ReturnType<typeof puzzleResults>) => enqueue(async () => {
    const local = await loadLocal(scope)
    const known = new Set(local.events.map(event=>event.id))
    const next = await puzzleMistakeEvents(attempt,results,Math.max(Date.now(),clock.current+1))
    return next.filter(event=>!known.has(event.id))
  }),[enqueue,scope])
  const importEvents = useCallback((incoming: StudyEvent[]) => enqueue(async () => {
    const local = await loadLocal(scope)
    if (languageEvents(incoming,language).length!==incoming.length) throw new Error('Bu yedek başka bir dile ait.')
    return restoreBackup(languageEvents(local.events,language), incoming)
  }), [enqueue, scope])
  const currentEvents = useMemo(()=>languageEvents(events,language),[events])
  const progress = useMemo(() => derive(currentEvents, today), [currentEvents, today])
  return { events:currentEvents, ready, today, fault, progress, record, recordPuzzle, importEvents, status, sync }
}
export type Study = ReturnType<typeof useStudy>

export function useStudyTimer(study: Study, enabled: boolean) {
  const { record, ready } = study
  useEffect(() => {
    if (!enabled || !ready) return
    let start = performance.now()
    let remainder = 0
    let lastInteraction = start
    let visible = document.visibilityState === 'visible'
    const tick = () => {
      const now = performance.now()
      if (visible) remainder += Math.max(0, Math.min(now, lastInteraction + 120_000) - start)
      start = now
      const seconds = Math.min(300, Math.floor(remainder / 1000))
      if (seconds < 1) return
      remainder -= seconds * 1000
      void record({ type: 'time', seconds }).catch(() => { remainder += seconds * 1000 })
    }
    const interact = () => { if (performance.now() - lastInteraction > 120_000) tick(); lastInteraction = performance.now() }
    const visibility = () => { tick(); visible = document.visibilityState === 'visible'; if (visible) interact() }
    const timer = window.setInterval(tick, 15_000)
    window.addEventListener('pointerdown', interact)
    window.addEventListener('keydown', interact)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', tick)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', interact)
      window.removeEventListener('keydown', interact)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', tick)
      tick()
    }
  }, [record, ready, enabled])
}
