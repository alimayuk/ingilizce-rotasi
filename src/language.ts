import type { StudyEvent } from './types'
const selected = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lang')
export const french = selected === 'fr'
export const bulgarian = selected === 'bg'
export const languageName = bulgarian ? 'Bulgarca' : french ? 'Fransızca' : 'İngilizce'
export const language = bulgarian ? 'bg' : french ? 'fr' : 'en'
export function languageEvents(events: StudyEvent[], lang: 'fr'|'en'|'bg') {
  return events.filter(event => (event.track ?? 'en') === lang)
}
