import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { derive } from '../src/learning'
import { loadLocal, newEvent, readBackup, restoreBackup, storeLocal, storeRemote } from '../src/persistence'

describe('cihaz kaydı ve yedek', () => {
  it('hesap verilerini ayırır ve sunucunun onayladığı kimliği tekrar kaydetmez', async () => {
    const saved = newEvent({type:'favorite',wordId:'w-go',value:true})
    await storeLocal('user-a',[saved],true)
    expect(await loadLocal('user-a')).toMatchObject({cursor:0,pending:[saved],events:[saved]})
    expect((await loadLocal('user-b')).events).toEqual([])
    await storeRemote('user-a',[saved],[saved],5)
    await storeRemote('user-a',[saved],[],4)
    expect(await loadLocal('user-a')).toMatchObject({cursor:5,pending:[],events:[saved]})
  })
  it('geçersiz yedeğe karşı mevcut kayıtları korur', () => {
    expect(() => readBackup('{"version":1,"events":[{"type":"settings","patch":{"goal":"20"}}]}')).toThrow()
    expect(() => readBackup('{"version":2,"events":[]}')).toThrow()
  })
  it('sıfırlamadan sonra geçmiş yedeği tarihleriyle geri alır ve aynı yedeği ikinci kez eklemez', async () => {
    const saved = {...newEvent({type:'time',seconds:31}),at:Date.parse('2024-10-10T14:00:00Z')}
    const reset = {...newEvent({type:'reset'}),at:Date.parse('2024-10-11T14:00:00Z')}
    const incoming = readBackup(JSON.stringify({version:1, events:[saved,saved]}))
    const added = await restoreBackup([saved,reset], incoming)
    expect(added).toHaveLength(1)
    expect(derive([saved,reset,...added],'2024-10-10').today.seconds).toBe(31)
    expect(await restoreBackup([saved,reset,...added],incoming)).toHaveLength(0)
  })
})
