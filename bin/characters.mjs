import { writeFileSync } from 'node:fs'
import { argv } from 'node:process'
import { differences, encode, text } from './encoding.mjs'

const [, , output] = argv
const characters = []

for (let point = 0; point < 0x110000; point++) {
  if (point < 0xd800 || point >= 0xe000) {
    characters.push(String.fromCodePoint(point))
  }
}

const points = (string) => [...string].map((character) => character.codePointAt(0))
const changing = characters.filter((character) => character.toUpperCase() !== character || character.toLowerCase() !== character)

function folds(flags) {
  const seen = new Set()
  const numbers = []
  let last = 0

  for (const character of changing) {
    const [point] = points(character)

    if (seen.has(point) || (flags === 'gi' && point > 0xffff)) {
      continue
    }

    const expression = new RegExp(`\\u${flags === 'giu' ? `{${point.toString(16)}}` : point.toString(16).padStart(4, '0')}`, flags)
    const group = [...changing.join('').matchAll(expression)].map((match) => match[0].codePointAt(0)).sort((a, b) => a - b)
    group.forEach((point) => seen.add(point))

    if (group.length > 1) {
      numbers.push(group.length, group[0] - last, ...differences(group).slice(1))
      last = group[0]
    }
  }

  return encode(numbers)
}

const uppercase = characters.filter((character) => points(character.toUpperCase()).length > 1)

function mappings(list, map) {
  let last = 0

  return encode(
    list.flatMap((character) => {
      const [point] = points(character)
      const mapped = points(map(character))
      const difference = point - last
      last = point
      return [difference, mapped.length, ...mapped]
    }),
  )
}

function simple(map) {
  let last = 0

  return encode(
    characters.flatMap((character) => {
      const [point] = points(character)
      const mapped = points(map(character))

      if (mapped.length > 1 || mapped[0] === point) {
        return []
      }

      const difference = point - last
      last = point
      return [difference, mapped[0]]
    }),
  )
}

const hangul = (character) => character >= '\uac00' && character <= '\ud7a3'
const decomposed = characters.filter((character) => !hangul(character) && character.normalize('NFD') !== character)
const compatible = characters.filter((character) => !hangul(character) && character.normalize('NFKD') !== character.normalize('NFD'))

function isComposite(character) {
  return character.normalize('NFC') === character
}

function step(character) {
  const parts = [...character.normalize('NFD')]

  if (!isComposite(character)) {
    return parts.join('')
  }

  const head = parts.slice(0, -1).join('').normalize('NFC')

  if ([...head].length !== 1) {
    throw new Error('Composite without a composed head')
  }

  return head + parts.at(-1)
}

const swaps = (first, second) => `a${first}${second}`.normalize('NFD') === `a${second}${first}`
const plain = characters.filter((character) => character.normalize('NFD') === character)
const marks = plain.filter((character) => swaps('\u0345', character) || swaps(character, '\u0334') || character === '\u0345' || character === '\u0334')
const classes = []

for (const mark of marks) {
  const index = classes.findIndex((list) => !swaps(list[0], mark) && !swaps(mark, list[0]))

  if (index === -1) {
    classes.push([mark])
  } else {
    classes[index].push(mark)
  }
}

classes.sort((a, b) => (swaps(a[0], b[0]) ? 1 : -1))

const composites = decomposed.filter(isComposite)
const others = decomposed.filter((character) => !isComposite(character))

writeFileSync(
  output,
  [
    'namespace ichor\n',
    text('UNICODE_FOLDS', folds('giu')),
    text('LEGACY_FOLDS', folds('gi')),
    text('LONG_UPPERCASE', mappings(uppercase, (character) => character.toUpperCase())),
    text('SIMPLE_UPPERCASE', simple((character) => character.toUpperCase())),
    text('SIMPLE_LOWERCASE', simple((character) => character.toLowerCase())),
    text('COMPOSITES', mappings(composites, step)),
    text('DECOMPOSITIONS', mappings(others, step)),
    text('COMPATIBLE', mappings(compatible, (character) => character.normalize('NFKD'))),
    text('COMBINING_CLASSES', encode(classes.flatMap((list) => [list.length, ...differences(list.flatMap((mark) => points(mark)))]))),
  ].join('\n'),
)
