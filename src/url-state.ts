import { useEffect, useSyncExternalStore } from 'react'

export function parseRoute(hash: string) {
  const [page, query = ''] = hash.replace(/^#/, '').split('?')
  return { page: page || 'home', params: new URLSearchParams(query) }
}
const snapshot = () => window.location.hash
const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  window.addEventListener('popstate', notify)
  window.addEventListener('routechange', notify)
  return () => {
    window.removeEventListener('hashchange', notify)
    window.removeEventListener('popstate', notify)
    window.removeEventListener('routechange', notify)
  }
}
export function updateParams(patch: Record<string, string | null>, replace = false) {
  const { page, params } = parseRoute(snapshot())
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === '') params.delete(key)
    else params.set(key, value)
  }
  const next = '#' + page + (params.size ? '?' + params.toString() : '')
  if (next === snapshot()) return
  window.history[replace ? 'replaceState' : 'pushState'](null, '', next)
  window.dispatchEvent(new Event('routechange'))
}
export function useUrlString(key: string, fallback = ''): [string, (value: string) => void] {
  const hash = useSyncExternalStore(subscribe, snapshot)
  return [parseRoute(hash).params.get(key) ?? fallback, value => updateParams({[key]: value, p: '1'}, key === 'q')]
}
export function useUrlBoolean(key: string): [boolean, (value: boolean) => void] {
  const [value, set] = useUrlString(key)
  return [value === '1', value => set(value ? '1' : '')]
}
export function pageIndex(value: string | null) {
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 ? number - 1 : 0
}
export function useUrlPage(): [number, (value: number) => void] {
  const hash = useSyncExternalStore(subscribe, snapshot)
  return [pageIndex(parseRoute(hash).params.get('p')), value => updateParams({p: String(value + 1)})]
}
export function usePageBounds(page: number, current: number) {
  useEffect(() => {
    const raw = parseRoute(window.location.hash).params.get('p')
    if (page !== current || (raw !== null && raw !== String(current + 1))) updateParams({p: String(current + 1)}, true)
  }, [page, current])
}
