import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { parsePersonalText, personalKey, readPersonalJson } from '../src/personal-words.ts'

const [path] = process.argv.slice(2)
if (!path) throw new Error('Metin dosyasının yolunu tırnak içinde ver.')
const output = 'personal/word-list.local.json'
const current = await readFile(output,'utf8').then(text=>readPersonalJson(JSON.parse(text)),error=>{
  if (error.code === 'ENOENT') return []
  throw error
})
const byId = new Map(current.map(entry=>[personalKey(entry),entry]))
for (const entry of parsePersonalText(await readFile(path, 'utf8'))) {
  const key = personalKey(entry)
  const previous = byId.get(key)
  const study = previous?.study
  byId.set(key,{...previous,...entry,existingWordId:previous?.existingWordId,
    study:study && entry.tags.some(tag=>tag.pos===study.pos) ? study : undefined})
}
const entries = [...byId.values()]
await mkdir('personal', {recursive:true})
await writeFile(output, JSON.stringify({version:1,entries}) + '\n')
console.log(entries.length + ' girdi · ' + new Set(entries.map(entry => entry.en)).size + ' benzersiz yazım')
