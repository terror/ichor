import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv } from 'node:process'
import { block, encode, encodeSequences, ranges, text } from './encoding.mjs'

const [, , test262, output, tables] = argv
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

function unescape(source) {
  return source.replace(/\\u\{([0-9A-F]+)\}|\\u([0-9A-F]{4})|\\x([0-9A-F]{2})/gi, (_, a, b, c) => String.fromCodePoint(parseInt(a ?? b ?? c, 16)))
}

const sequences = new Map()

for (const file of readdirSync(join(root, 'strings')).sort()) {
  if (!file.includes('-negative-')) {
    const canonical = file.replace('.js', '')
    const source = readFileSync(join(root, 'strings', file), 'utf8')
    const list = source.slice(source.indexOf('matchStrings: ['), source.indexOf(']', source.indexOf('matchStrings: [')))
    const strings = [...list.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => unescape(match[1]))
    const expression = new RegExp(`^\\p{${canonical}}$`, 'v')

    if (strings.some((string) => !expression.test(string))) {
      throw new Error(`${canonical} differs from the one in Node`)
    }

    sequences.set(canonical, strings)
    kinds.STRING.set(canonical, new Set([canonical]))
  }
}

const parts = new Set([...sequences].filter(([name]) => name !== 'RGI_Emoji').flatMap(([, strings]) => strings))

if (parts.size !== new Set(sequences.get('RGI_Emoji')).size || sequences.get('RGI_Emoji').some((string) => !parts.has(string))) {
  throw new Error('RGI_Emoji is not the union of the other properties')
}

sequences.set('RGI_Emoji', [])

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

const points = (expression) => encode(ranges(expression))

writeFileSync(
  tables,
  [
    'namespace ichor\n',
    block('GENERAL_RANGES', [...kinds.GENERAL.keys()].map((name) => points(`\\p{gc=${name}}`))),
    block('SCRIPT_RANGES', [...kinds.SCRIPT.keys()].map((name) => points(`\\p{sc=${name}}`))),
    block('EXTENSION_RANGES', [...kinds.SCRIPT.keys()].map((name) => points(`\\p{scx=${name}}`))),
    block('BINARY_RANGES', [...kinds.BINARY.keys()].map((name) => points(`\\p{${name}}`))),
    block('SEQUENCES', [...sequences.values()].map(encodeSequences)),
    text('CASED_RANGES', points('\\p{Cased}')),
    text('IGNORABLE_RANGES', points('\\p{Case_Ignorable}')),
  ].join('\n'),
)
