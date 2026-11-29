import { createClient } from '@supabase/supabase-js'
import { isEvent, loadLocal, storeRemote } from './persistence'
import type { StudyEvent } from './types'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloud = url && key ? createClient(url, key) : null
export const cloudConfigIncomplete = Boolean(url) !== Boolean(key)
export async function syncAccount(scope: string) {
  if (!cloud) return
  const local = await loadLocal(scope)
  let cursor = local.cursor
  for (let offset = 0; ; offset += 30) {
    const outgoing = local.pending.slice(offset, offset + 30)
    const { data, error } = await cloud.rpc('sync_study_events', { expected_account: scope, after_sequence: cursor, outgoing })
    if (error) throw error
    if (!Array.isArray(data)) throw new Error('Sunucu geçerli bir senkronizasyon yanıtı vermedi.')
    const events: StudyEvent[] = []
    for (const row of data) {
      const sequence = Number(row.sequence)
      if (!Number.isSafeInteger(sequence) || sequence <= cursor || !isEvent(row.payload)) {
        throw new Error('Bir sunucu kaydı doğrulanamadı.')
      }
      cursor = sequence
      events.push(row.payload)
    }
    await storeRemote(scope, events, outgoing, cursor)
    if (data.length < 100 && offset + 30 >= local.pending.length) break
  }
}
