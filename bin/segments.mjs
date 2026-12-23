import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv } from 'node:process'
import { encode, text } from './encoding.mjs'

const [, , segments, output] = argv
const LIMIT = 0x110000

const GRAPHEMES = ['Other', 'CR', 'LF', 'Control', 'Extend', 'ZWJ', 'Regional_Indicator', 'Prepend', 'SpacingMark', 'L', 'V', 'T', 'LV', 'LVT']
const CONJUNCTS = ['None', 'Consonant', 'Extend', 'Linker']
const WORDS = [
  'Other', 'CR', 'LF', 'Newline', 'Extend', 'ZWJ', 'Format', 'Regional_Indicator', 'Katakana', 'Hebrew_Letter', 'ALetter',
  'Single_Quote', 'Double_Quote', 'MidNumLet', 'MidLetter', 'MidNum', 'Numeric', 'ExtendNumLet', 'WSegSpace',
]
const SENTENCES = [
  'Other', 'CR', 'LF', 'Sep', 'Extend', 'Format', 'Sp', 'Lower', 'Upper', 'OLetter', 'Numeric', 'ATerm', 'SContinue', 'STerm', 'Close',
]
const IDEOGRAPHIC = ['Han', 'Hiragana', 'Thai', 'Lao', 'Khmer', 'Myanmar']

function* entries(file) {
  for (const line of readFileSync(join(segments, file), 'utf8').split('\n')) {
    const [span, ...values] = line.split('#')[0].split(';').map((field) => field.trim())

    if (values.length > 0) {
      const [first, last = first] = span.split('..').map((point) => parseInt(point, 16))
      yield [first, last, values]
    }
  }
}

function add(classes, file, value) {
  for (const [first, last, values] of entries(file)) {
    const amount = value(values)

    if (amount === -1) {
      throw new Error(`unknown value ${values} in ${file}`)
    }

    for (let point = first; point <= last; point++) {
      classes[point] += amount
    }
  }
}

function table(name, classes) {
  const numbers = []
  let start = 0

  for (let point = 1; point <= LIMIT; point++) {
    if (point === LIMIT || classes[point] !== classes[start]) {
      numbers.push(point - start, classes[start])
      start = point
    }
  }

  return text(name, encode(numbers))
}

const pictographic = (weight) => ([name]) => (name === 'Extended_Pictographic' ? weight : 0)
const graphemes = new Uint8Array(LIMIT)
const words = new Uint8Array(LIMIT)
const sentences = new Uint8Array(LIMIT)

add(graphemes, 'GraphemeBreakProperty.txt', ([name]) => GRAPHEMES.indexOf(name))
add(graphemes, 'DerivedCoreProperties.txt', ([name, value]) => (name === 'InCB' ? 16 * CONJUNCTS.indexOf(value) : 0))
add(graphemes, 'emoji-data.txt', pictographic(64))
add(words, 'WordBreakProperty.txt', ([name]) => WORDS.indexOf(name))
add(words, 'emoji-data.txt', pictographic(32))
add(words, 'Scripts.txt', ([name]) => (IDEOGRAPHIC.includes(name) ? 64 : 0))
add(sentences, 'SentenceBreakProperty.txt', ([name]) => SENTENCES.indexOf(name))

writeFileSync(output, ['namespace ichor\n', table('GRAPHEME_CLASSES', graphemes), table('WORD_CLASSES', words), table('SENTENCE_CLASSES', sentences)].join('\n'))
