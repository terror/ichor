import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv } from 'node:process'

const [, , test262, output] = argv
const root = join(test262, 'test/built-ins/RegExp/property-escapes/generated')
const kinds = { GENERAL: new Map(), SCRIPT: new Map(), BINARY: new Map(), STRING: new Map() }

for (const file of readdirSync(root).filter((name) => name.endsWith('.js')).sort()) {
  const source = readFileSync(join(root, file), 'utf8')
  const expressions = [...source.matchAll(/\/\^\\p\{([^}]+)\}\+\$\/u/g)].map((match) => match[1])

  if (file.startsWith('Script_Extensions_-_')) {
    continue
  }

  const canonical = file.replace(/^(General_Category|Script)_-_/, '').replace('.js', '')
  const kind = file.startsWith('General_Category') ? 'GENERAL' : file.startsWith('Script') ? 'SCRIPT' : 'BINARY'
  const names = expressions.map((text) => text.split('=').at(-1))
  kinds[kind].set(canonical, new Set([canonical, ...names]))
}

for (const file of readdirSync(join(root, 'strings')).sort()) {
  if (!file.includes('-negative-')) {
    const canonical = file.replace('.js', '')
    kinds.STRING.set(canonical, new Set([canonical]))
  }
}

function array(name, type, values) {
  const lines = []

  for (let i = 0; i < values.length; i += 8) {
    lines.push(`  ${values.slice(i, i + 8).join(', ')},`)
  }

  return `${name}: [${type}; ${values.length}] = [\n${lines.join('\n')}\n]\n`
}

const sections = ['namespace ichor.syntax\n']

for (const [kind, properties] of Object.entries(kinds)) {
  const canonical = [...properties.keys()]
  const names = canonical.flatMap((name, id) => [...properties.get(name)].map((alias) => [alias, id]))
  sections.push(array(`pub const ${kind}_PROPERTIES`, 'str', canonical.map((name) => JSON.stringify(name))))
  sections.push(array(`priv const ${kind}_NAMES`, 'str', names.map(([alias]) => JSON.stringify(alias))))
  sections.push(array(`priv const ${kind}_IDS`, 'u8', names.map(([, id]) => id)))
}

writeFileSync(output, sections.join('\n'))
