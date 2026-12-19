import type { StudyEvent } from './types'
export const french = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lang') === 'fr'
export const languageName = french ? 'Fransızca' : 'İngilizce'
export const language = french ? 'fr' : 'en'
export function languageEvents(events: StudyEvent[], lang: 'fr'|'en') {
  return events.filter(event => (event.track ?? 'en') === lang)
}
