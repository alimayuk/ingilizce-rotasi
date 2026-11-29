import { readFile, writeFile } from 'node:fs/promises'
const groups = { word: 'words', grammar: 'grammar', tenses: 'tenses', sentence: 'sentences', conversation: 'conversation' }
const quote = value => "'" + value.replaceAll("'", "''") + "'"
const statements = []
const advanced = JSON.parse(await readFile('src/data/advanced-words.json', 'utf8'))
for (const [kind, path] of Object.entries(groups)) {
  const items = JSON.parse(await readFile('src/data/' + path + '.json', 'utf8'))
  if (kind === 'word') items.push(...advanced)
  if (kind === 'grammar') items.push(...JSON.parse(await readFile('src/data/grammar-expanded.json','utf8')))
  const values = items.map((item, i) => '(' + [quote(item.id), quote(kind), i + 1, quote(JSON.stringify(item)) + '::jsonb'].join(', ') + ')')
  statements.push('delete from public.catalog_items where kind = ' + quote(kind) + ';')
  statements.push('insert into public.catalog_items (id, kind, position, body) values\n' + values.join(',\n') + ';')
}
const allWords = JSON.parse(await readFile('src/data/words.json', 'utf8'))
const extraVerbs = JSON.parse(await readFile('src/data/extra-verbs.json', 'utf8'))
const examples = JSON.parse(await readFile('src/data/verb-examples.json', 'utf8'))
const sortVerbs = group => group.sort((a, b) => Number(b.verb.irregular) - Number(a.verb.irregular))
const verbs = [...sortVerbs([...allWords.filter(w => w.verb), ...extraVerbs]), ...sortVerbs(advanced.filter(w => w.verb))]
const verbValues = verbs.map((verb, i) => '(' + [quote('verb-' + verb.en), "'verb'", i+1, quote(JSON.stringify({...verb, samples: verb.samples ?? examples[verb.en]})) + '::jsonb'].join(', ') + ')')
statements.push("delete from public.catalog_items where kind = 'verb';")
statements.push('insert into public.catalog_items (id, kind, position, body) values\n' + verbValues.join(',\n') + ';')
await writeFile('supabase/seed.sql', ['begin;', ...statements, 'commit;', ''].join('\n'))
