import { readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'

const [, , directory, output] = argv

const NAMES = {
  ichor: 'Ichor',
  boa: 'Boa',
  hermes: 'Hermes',
  jsc: 'JavaScriptCore',
  kiesel: 'Kiesel',
  njs: 'njs',
  nova: 'Nova',
  porffor: 'Porffor',
  qjs: 'QuickJS',
  qjs_ng: 'QuickJS-ng',
  quickjs: 'QuickJS',
  'quickjs-ng': 'QuickJS-ng',
  sm: 'SpiderMonkey',
  spidermonkey: 'SpiderMonkey',
  v8: 'V8',
  xs: 'XS',
}

const INTERPRETERS = ['boa', 'hermes', 'quickjs', 'quickjs-ng']

const read = async (name) => (await fetch(`https://data.test262.fyi/${name}.json`)).json()

const [index, meta] = await Promise.all([read('index'), read('meta')])
const { revision } = meta.test262
const [passed, total] = JSON.parse(readFileSync('test262/score.json', 'utf8'))
  .message.split('/')
  .map((count) => Number(count.replaceAll(',', '')))
const commit = readFileSync('justfile', 'utf8').match(/^test262-commit := '(\w+)'$/m)[1]

const versions = Object.fromEntries(
  readFileSync(`${directory}/versions.txt`, 'utf8')
    .trim()
    .split('\n')
    .map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]),
)

const tested = Object.entries(index.engines)
  .filter(([, count]) => count > 0)
  .map(([id, count]) => {
    const base = id.replace(/_exp$/, '')

    return {
      id: `${id}-test262`,
      name: base === id ? NAMES[id] : `${NAMES[base]}, experimental features on`,
      version: meta.engines[id].split(' (')[0],
      mode: 'interpreter',
      test262: { passed: count, total: index.total, revision },
      octane: null,
    }
  })

const measured = Object.entries(JSON.parse(readFileSync(`${directory}/octane.json`, 'utf8'))).map(([id, octane]) => {
  const base = id.replace(/-interpreter$/, '')

  return {
    id,
    name: NAMES[base],
    version: versions[base],
    mode: base !== id || INTERPRETERS.includes(id) ? 'interpreter' : 'jit',
    test262: id === 'ichor' ? { passed, total, revision: commit.slice(0, revision.length) } : null,
    octane,
  }
})

const results = { measured: versions.date, machine: versions.machine, engines: [...measured, ...tested] }

writeFileSync(output, `${JSON.stringify(results, null, 2)}\n`)
