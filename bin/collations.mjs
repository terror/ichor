import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { encode } from './encoding.mjs'

const PRIMARY_GAP = 8192
const SECONDARY_GAP = 128
const TERTIARY_GAP = 256
const HAN_SKIP = 17
const UNASSIGNED_SKIP = 0x110000 / PRIMARY_GAP + 1
const COMMON_SKIP = 12

const SHORT = { phonebook: 'phonebk', traditional: 'trad', dictionary: 'dict', gb2312han: 'gb2312' }

const GROUPS = {
  SPACE: 'space',
  PUNCTUATION: 'punct',
  SYMBOL: 'symbol',
  CURRENCY: 'currency',
  DIGIT: 'digit',
}

const SPECIAL = ['space', 'punct', 'symbol', 'currency', 'digit']

class Weight {
  constructor(parent, root, own) {
    this.parent = parent
    this.root = root
    this.own = own ?? this
    this.after = []
    this.children = new Map()
  }

  child(root) {
    if (!this.children.has(root)) {
      this.children.set(root, new Weight(this, root))
    }

    return this.children.get(root)
  }

  next() {
    const node = new Weight(this.parent, this.root, this.own)
    const { after } = this.own
    after.splice(this === this.own ? 0 : after.indexOf(this) + 1, 0, node)
    return node
  }

  previous() {
    const { after } = this.own

    if (this !== this.own) {
      return after[after.indexOf(this) - 1] ?? this.own
    }

    const root = this.parent.child(this.root - 1)
    return root.after.at(-1) ?? root
  }

  value(unit, room = 1) {
    const gap = unit * room
    const offset = this === this.own ? 0 : this.own.after.indexOf(this) + 1

    if (offset >= gap) {
      throw new Error(`more than ${gap} weights after ${this.root}`)
    }

    return this.root * unit + offset
  }
}

const SEPARATOR = '\u{10ffff}'

const SPACE = /[\t-\r \u0085\u200e\u200f\u2028\u2029]/

const ESCAPE = /\\(?:u([0-9A-Fa-f]{4})|U([0-9A-Fa-f]{8})|([\s\S]))/g

const unescape = (text) => text.replace(ESCAPE, (_, short, long, plain) => plain ?? String.fromCodePoint(parseInt(short ?? long, 16)))

const zigzag = (value) => (value < 0 ? -value * 2 - 1 : value * 2)
const points = (text) => [...text].map((character) => character.codePointAt(0))

function ranked(values, offset) {
  const sorted = [...new Set(values)].sort((left, right) => left - right)
  return new Map(sorted.map((value, i) => [value, i + offset]))
}

function weight(text) {
  return text.trim() === '' ? 0 : parseInt(text.trim().replaceAll(' ', '').padEnd(8, '0'), 16)
}

function parseRoot(path) {
  const lines = readFileSync(path, 'utf8').split('\n')
  const entries = []
  const groups = []
  const han = []
  const fixed = {}
  let numeric

  for (const line of lines) {
    const radical = line.match(/^\[radical [^=]+=[^:]*:(.*)\]$/)
    const special = line.match(/^\[(first|last) ([a-z -]+?) \[([^\]]*)\]\]/)
    const match = line.match(/^((?:[0-9A-F]+ )*[0-9A-F]+)( \| [0-9A-F]+)?;\s*(\[.*?\])\s*(?:#\s*(.*))?$/)

    if (radical) {
      han.push(radical[1])
    } else if (special) {
      fixed[`${special[1]} ${special[2]}`] = special[3].split(',').map((part) => part.trim())
    } else if (match) {
      const elements = [...match[3].matchAll(/\[([^\]]*)\]/g)].map(([, element]) => {
        const parts = element.split(',')
        const [primary, secondary, tertiary] = parts.length === 3 ? parts : [parts[0], '05', parts[1] ?? '05']
        const third = weight(tertiary)
        const character = primary.match(/^U\+([0-9A-F]+)$/)

        if (character) {
          return { character: parseInt(character[1], 16), primary: 0, secondary: weight(secondary), tertiary: third & 0x3fffffff, case: third >>> 30 }
        }

        return { primary: weight(primary), secondary: weight(secondary), tertiary: third & 0x3fffffff, case: third >>> 30 }
      })

      const scalars = match[1].split(' ').map((point) => parseInt(point, 16))

      if (scalars[0] === 0xfdd1) {
        groups.push({ primary: elements[0].primary, label: match[4].split(' first primary')[0].trim() })
      }

      if (scalars[0] === 0xfdd0) {
        numeric ??= elements[0].primary
      } else {
        const suffix = match[2] === undefined ? [] : [parseInt(match[2].slice(3), 16)]
        entries.push({ prefix: suffix.length > 0 ? scalars : [], scalars: suffix.length > 0 ? suffix : scalars, elements })
      }
    }
  }

  return { entries, groups, numeric, han: han.join(''), fixed }
}

function hanOrder(text) {
  const characters = points(text)
  const order = []

  for (let i = 0; i < characters.length; i++) {
    if (characters[i + 1] === 0x2d) {
      for (let point = characters[i]; point <= characters[i + 2]; point++) {
        order.push(point)
      }

      i += 2
    } else {
      order.push(characters[i])
    }
  }

  return order
}

const SCRIPTS = {
  LATIN: 'Latn',
  GREEK: 'Grek',
  CYRILLIC: 'Cyrl',
  GEORGIAN: 'Geor',
  ARMENIAN: 'Armn',
  HEBREW: 'Hebr',
  ARABIC: 'Arab',
  ETHIOPIC: 'Ethi',
  DEVANAGARI: 'Deva',
  BENGALI: 'Beng',
  GURMUKHI: 'Guru',
  GUJARATI: 'Gujr',
  ORIYA: 'Orya',
  TAMIL: 'Taml',
  TELUGU: 'Telu',
  KANNADA: 'Knda',
  MALAYALAM: 'Mlym',
  SINHALA: 'Sinh',
  THAI: 'Thai',
  LAO: 'Laoo',
  TIBETAN: 'Tibt',
  MYANMAR: 'Mymr',
  KHMER: 'Khmr',
  MONGOLIAN: 'Mong',
  CHEROKEE: 'Cher',
  HANGUL: 'Hang',
  HIRAGANA: 'Kana',
  KATAKANA: 'Kana',
  BOPOMOFO: 'Bopo',
}

export function collations(common) {
  const root = parseRoot(join(common, 'uca/FractionalUCA.txt'))
  const unknown = { primary: 0, secondary: 0, tertiary: 0, case: 0 }
  const kept = root.entries.filter(({ scalars, elements }) => {
    const text = String.fromCodePoint(...scalars)
    return scalars.length > 1 || text.normalize('NFD') === text
  })
  const all = kept.flatMap(({ elements }) => elements)
  const special = Object.fromEntries(
    Object.entries(root.fixed)
      .filter(([, parts]) => parts.every((part) => !part.includes('X')))
      .map(([name, [primary, secondary, tertiary]]) => [name, { primary: weight(primary), secondary: weight(secondary), tertiary: weight(tertiary) & 0x3fffffff, case: 0 }]),
  )
  const lastRegular = special['last regular'].primary
  const primaries = ranked([...all.map(({ primary }) => primary), ...root.groups.map(({ primary }) => primary), root.numeric], 0)
  const secondaries = ranked([0, ...all.map(({ secondary }) => secondary), special['last secondary ignorable'].secondary], 0)
  const tertiaries = ranked([0, ...all.map(({ tertiary }) => tertiary), special['last secondary ignorable'].tertiary], 0)
  const regular = primaries.get(lastRegular)

  for (const [value, rank] of primaries) {
    if (rank > regular) {
      primaries.set(value, undefined)
    }
  }

  const order = hanOrder(root.han)
  const firstHan = regular + HAN_SKIP
  const trailing = firstHan + order.length

  for (const value of [...primaries].filter(([, rank]) => rank === undefined).map(([value]) => value).sort((left, right) => left - right)) {
    primaries.set(value, trailing + UNASSIGNED_SKIP + [...primaries.values()].filter((rank) => rank >= trailing).length)
  }

  const common2 = secondaries.get(0x05000000) + 1
  const common3 = tertiaries.get(0x05000000) + 1
  const second = (value) => (value === 0 ? 0 : secondaries.get(value) + (secondaries.get(value) < common2 ? 1 : COMMON_SKIP))
  const third = (value) => (value === 0 ? 0 : tertiaries.get(value) + 1)

  if ((secondaries.size + COMMON_SKIP) * SECONDARY_GAP > 0xffff || (tertiaries.size + 1) * TERTIARY_GAP > 0x3fff) {
    throw new Error('too many weights')
  }

  const lead = ({ character, primary }) => (character === undefined ? primaries.get(primary) : ranks.get(character))
  const convert = (element) => [lead(element), second(element.secondary), third(element.tertiary), element.case]

  const ranks = new Map(order.map((point, i) => [point, firstHan + i]))

  const mapping = new Map()

  for (const { prefix, scalars, elements } of kept) {
    const converted = elements.map(convert)
    const text = String.fromCodePoint(...scalars)
    mapping.set(prefix.length === 0 ? text : `${String.fromCodePoint(...prefix)}${SEPARATOR}${text}`, converted.filter((element) => element.some((part) => part > 0)))
  }

  const position = (name) => convert(special[name] ?? unknown)
  const fixed = Object.fromEntries(Object.keys(special).map((name) => [name, position(name)]))
  fixed['last regular'][0] = regular + 1
  fixed['first implicit'] = [firstHan, common2, common3, 0]

  const boundaries = [
    ...root.groups.map(({ primary, label }) => ({ start: primaries.get(primary), name: GROUPS[label] ?? SCRIPTS[label] ?? label })),
    { start: regular + 1, name: 'Hani' },
  ]
    .filter(({ start }) => start < trailing)
    .sort((left, right) => left.start - right.start)

  const context = { mapping, ranks, fixed, boundaries, common2, common3, trailing, variable: boundaries.find(({ name }) => name === 'symbol').start }
  const records = new Map()

  records.set('root', encodeRoot(context))
  records.set('han', encode(encodeHan(order)))
  records.set('info', encode([context.variable, firstHan, common2, common3, trailing, primaries.get(root.numeric)]))

  const sources = new Map()

  for (const file of readdirSync(join(common, 'collation')).sort()) {
    const text = readFileSync(join(common, 'collation', file), 'utf8')
    const locale = file.replace('.xml', '').replaceAll('_', '-').replace(/^root$/, 'und')

    for (const [, attributes, body] of text.matchAll(/<collation ([^>]*[^/])>([\s\S]*?)<\/collation\s*>/g)) {
      if (!/alt=["']proposed|draft=["']unconfirmed/.test(attributes)) {
        const type = attributes.match(/type=["']([\w-]+)["']/)[1]
        const rules = [...body.matchAll(/<cr>\s*(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))\s*<\/cr>/g)].map(([, data, plain]) => data ?? plain).join('\n')
        sources.set(`${locale}/${SHORT[type] ?? type}`, unescape(rules))
      }
    }
  }

  for (const [name, rules] of sources) {
    if (!name.includes('/private-') && name !== 'und/standard') {
      records.set(name, new Tailoring(context, sources).build(rules, name))
    }
  }

  return records
}

function encodeElements(numbers, elements, state) {
  numbers.push(elements.length)

  for (const [primary, secondary, tertiary, casing] of elements) {
    numbers.push(primary === 0 ? 0 : zigzag(primary - state.primary) + 1, secondary, tertiary * 4 + casing)
    state.primary = primary === 0 ? state.primary : primary
  }
}

function encodeRoot({ mapping }) {
  const state = { primary: 0, point: 0 }
  const entries = [...mapping].map(([key, elements]) => {
    const [text, prefix] = key.split(SEPARATOR).reverse()
    return { prefix: points(prefix ?? ''), scalars: points(text), elements }
  })
  entries.sort((left, right) => left.scalars[0] - right.scalars[0] || left.scalars.length + left.prefix.length - right.scalars.length - right.prefix.length)
  const numbers = [entries.length]

  for (const { prefix, scalars, elements } of entries) {
    numbers.push(prefix.length * 32 + scalars.length, zigzag(scalars[0] - state.point), ...scalars.slice(1), ...prefix)
    state.point = scalars[0]
    encodeElements(numbers, elements, state)
  }

  return encode(numbers)
}

function encodeHan(order) {
  const numbers = []
  let last = 0

  for (let i = 0; i < order.length; ) {
    let length = 1

    while (order[i + length] === order[i] + length) {
      length++
    }

    numbers.push(zigzag(order[i] - last), length)
    last = order[i] + length
    i += length
  }

  return [numbers.length / 2, ...numbers]
}

class Tailoring {
  constructor(context, sources) {
    this.context = context
    this.sources = sources
    this.top = new Weight(undefined, 0)
    this.tailored = new Map()
    this.suppressed = new Set()
    this.settings = { backwards: 0, shifted: 0, caseFirst: 0, reorder: [] }
    this.elements = []
  }

  build(rules, name) {
    this.name = name
    this.run(rules)
    return this.encode()
  }

  node([primary, secondary, tertiary]) {
    return this.top.child(primary).child(secondary).child(tertiary)
  }

  lookup(prefix, text) {
    const key = prefix === '' ? text : `${prefix}${SEPARATOR}${text}`

    if (this.tailored.has(key)) {
      return this.tailored.get(key).elements
    }

    const root = this.context.mapping.get(key)

    if (root !== undefined && ([...text].length === 1 || !this.suppressed.has(text.codePointAt(0)))) {
      return root.map((element) => ({ node: this.node(element), case: element[3] }))
    }

    const point = text.codePointAt(0)

    if (prefix === '' && [...text].length === 1 && this.context.ranks.has(point)) {
      const { ranks, common2, common3 } = this.context
      return [{ node: this.node([ranks.get(point), common2, common3]), case: 0 }]
    }

    return undefined
  }

  collate(text) {
    const characters = [...text.normalize('NFD')]
    const result = []

    for (let i = 0; i < characters.length; ) {
      let length = Math.min(characters.length - i, 31)

      while (length > 0) {
        const part = characters.slice(i, i + length).join('')
        const found = (i > 0 ? this.lookup(characters[i - 1], part) : undefined) ?? this.lookup('', part)

        if (found !== undefined) {
          result.push(...found)
          break
        }

        length--
      }

      if (length === 0) {
        throw new Error(`no elements for ${characters[i]} (${characters[i].codePointAt(0).toString(16)}) in ${this.name}`)
      }

      i += length
    }

    return result
  }

  rooted(text) {
    const saved = [this.tailored, this.suppressed]
    this.tailored = new Map()
    this.suppressed = new Set()

    try {
      return this.collate(text)
    } catch {
      return []
    } finally {
      ;[this.tailored, this.suppressed] = saved
    }
  }

  strength({ node }) {
    if (node.parent.parent.root > 0) {
      return 1
    }

    if (node.parent.root > 0 || node.parent !== node.parent.own) {
      return 2
    }

    return node.root > 0 || node !== node.own ? 3 : 15
  }

  trim(strength) {
    while (this.elements.length > 0 && this.strength(this.elements.at(-1)) > strength) {
      this.elements.pop()
    }

    if (this.elements.length === 0) {
      this.elements = [{ node: this.node([0, 0, 0]), case: 0 }]
    }
  }

  step(strength, before) {
    const { common2, common3 } = this.context
    const tertiary = this.elements.at(-1).node
    const secondary = tertiary.parent
    const primary = secondary.parent
    const move = (node) => (before ? node.previous() : node.next())

    if (strength === 1) {
      return move(primary).child(common2).child(common3)
    }

    if (strength === 2) {
      return move(secondary).child(common3)
    }

    return move(tertiary)
  }

  reset(text, before) {
    const position = text.match(/^\[(first|last) ([a-z ]+)\]$/)

    if (position) {
      const name = `${position[1]} ${position[2]}`
      const element = this.context.fixed[name]

      if (element === undefined) {
        throw new Error(`unknown position ${name}`)
      }

      this.elements = [{ node: this.node(element), case: 0 }]
    } else {
      this.elements = this.collate(text)
    }

    if (before > 0) {
      this.trim(before)
      this.elements[this.elements.length - 1] = { node: this.step(before, true), case: 0 }
    }
  }

  relate(strength, prefix, text, extension) {
    const normal = text.normalize('NFD')

    if (strength < 4) {
      this.trim(strength)
      this.elements[this.elements.length - 1] = { node: this.step(strength, false), case: 0 }
    }

    const primaries = this.elements.filter((element) => this.strength(element) === 1).length
    const cases = this.rooted(normal)
      .filter((element) => this.strength(element) === 1)
      .map((element) => element.case)
    const last = cases.slice(Math.max(primaries - 1, 0))
    const own = [...cases.slice(0, Math.max(primaries - 1, 0)), last.every((value) => value === last[0]) ? (last[0] ?? 0) : 1]
    let seen = 0

    this.elements = this.elements.map((element) => {
      const strength = this.strength(element)
      return { node: element.node, case: strength === 1 ? (own[seen++] ?? 0) : strength === 3 ? 2 : 0 }
    })

    const elements = [...this.elements.filter((element) => this.strength(element) < 15), ...(extension === '' ? [] : this.collate(extension))]
    const before = prefix.normalize('NFD')
    this.tailored.delete(before === '' ? normal : `${before}${SEPARATOR}${normal}`)
    this.tailored.set(before === '' ? normal : `${before}${SEPARATOR}${normal}`, { prefix: before, text: normal, elements })
  }

  setting(text) {
    const [name, ...values] = text.split(/\s+/)

    if (name === 'import') {
      const match = values[0].match(/^(.*?)(?:-u-co-(.*))?$/)
      const type = match[2] ?? 'standard'
      const source = this.sources.get(`${match[1]}/${type}`)

      if (source === undefined && type !== 'standard') {
        throw new Error(`cannot import ${values[0]}`)
      }

      this.run(source ?? '')
    } else if (name === 'reorder') {
      this.settings.reorder = values
    } else if (name === 'backwards') {
      this.settings.backwards = 1
    } else if (name === 'alternate') {
      this.settings.shifted = values[0] === 'shifted' ? 1 : 0
    } else if (name === 'caseFirst') {
      this.settings.caseFirst = ['off', 'lower', 'upper'].indexOf(values[0])
    } else if (name === 'suppressContractions') {
      for (const point of expand(text.slice(text.indexOf('[') + 1, -1))) {
        this.suppressed.add(point)
      }
    } else if (!['normalization', 'optimize', 'strength', 'caseLevel'].includes(name)) {
      throw new Error(`unknown setting ${text}`)
    }
  }

  run(rules) {
    const reader = new Reader(rules)

    for (;;) {
      reader.skip()
      const character = reader.peek()

      if (character === undefined) {
        return
      }

      if (character === '[') {
        this.setting(reader.bracket().slice(1, -1).trim())
      } else if (character === '&') {
        reader.at++
        reader.skip()
        let before = 0

        if (reader.rest().startsWith('[before')) {
          before = Number(reader.bracket().match(/\d/)[0])
          reader.skip()
        }

        this.reset(reader.peek() === '[' ? reader.bracket() : reader.word(), before)
      } else {
        const [operator, star] = reader.operator()
        const strength = operator === '=' ? 4 : operator.length
        const first = reader.word()

        if (star) {
          for (const point of expand(first)) {
            this.relate(strength, '', String.fromCodePoint(point), '')
          }

          continue
        }

        reader.skip()
        let prefix = ''
        let text = first
        let extension = ''

        if (reader.peek() === '|') {
          reader.at++
          prefix = first
          text = reader.word()
          reader.skip()
        }

        if (reader.peek() === '/') {
          reader.at++
          extension = reader.word()
        }

        this.relate(strength, prefix, text, extension)
      }
    }
  }

  reordering() {
    const { reorder } = this.settings

    if (reorder.length === 0) {
      return []
    }

    const { boundaries, trailing } = this.context
    const blocks = boundaries.map(({ start, name }, i) => ({ name, start, end: boundaries[i + 1]?.start ?? trailing }))
    const listed = reorder.map((name) => (name === 'Hira' ? 'Kana' : name))
    const front = SPECIAL.filter((name) => !listed.includes(name))
    const others = blocks.filter(({ name }) => !listed.includes(name) && !front.includes(name))
    const order = [...front.flatMap((name) => blocks.filter((block) => block.name === name))]
    let placed = false

    for (const name of listed) {
      if (name === 'others') {
        order.push(...others)
        placed = true
      } else {
        const found = blocks.filter((block) => block.name === name)

        if (found.length === 0) {
          throw new Error(`unknown group ${name} in ${this.name}`)
        }

        order.push(...found)
      }
    }

    if (!placed) {
      order.push(...others)
    }

    let start = blocks[0].start
    const moved = new Map()

    for (const block of order) {
      moved.set(block, start)
      start += block.end - block.start
    }

    const result = []

    for (const block of blocks) {
      const offset = moved.get(block) - block.start

      if (result.at(-1)?.[1] === offset) {
        result.at(-1)[0] = block.end
      } else {
        result.push([block.end, offset])
      }
    }

    return result
  }

  encode() {
    const { backwards, shifted, caseFirst } = this.settings
    const ranges = this.reordering()
    const numbers = [backwards, shifted, caseFirst, ranges.length, ...ranges.flatMap(([end, offset]) => [end, zigzag(offset)])]
    const suppressed = [...this.suppressed]
    numbers.push(suppressed.length, ...suppressed, this.tailored.size)
    const state = { primary: 0, point: 0 }

    for (const { prefix, text, elements } of this.tailored.values()) {
      const scalars = points(text)
      const before = points(prefix)
      numbers.push(before.length * 32 + scalars.length, zigzag(scalars[0] - state.point), ...scalars.slice(1), ...before)
      state.point = scalars[0]
      encodeElements(
        numbers,
        elements.map(({ node, case: casing }) => [node.parent.parent.value(PRIMARY_GAP, node.parent.parent.root === this.context.fixed['last regular'][0] ? HAN_SKIP - 1 : 1), node.parent.value(SECONDARY_GAP, node.parent.root === this.context.common2 ? COMMON_SKIP : 1), node.value(TERTIARY_GAP), casing]),
        state,
      )
    }

    return encode(numbers)
  }
}

function* expand(text) {
  const characters = points(text)

  for (let i = 0; i < characters.length; i++) {
    if (characters[i] === 0x20) {
      continue
    }

    if (characters[i + 1] === 0x2d && i + 2 < characters.length) {
      for (let point = characters[i]; point <= characters[i + 2]; point++) {
        yield point
      }

      i += 2
    } else {
      yield characters[i]
    }
  }
}

class Reader {
  constructor(text) {
    this.text = text
    this.at = 0
  }

  peek() {
    return this.text[this.at]
  }

  rest() {
    return this.text.slice(this.at, this.at + 16)
  }

  skip() {
    for (;;) {
      while (SPACE.test(this.peek() ?? '')) {
        this.at++
      }

      if (this.peek() !== '#') {
        return
      }

      while (this.peek() !== undefined && this.peek() !== '\n') {
        this.at++
      }
    }
  }

  bracket() {
    const start = this.at
    let depth = 0

    do {
      depth += this.peek() === '[' ? 1 : this.peek() === ']' ? -1 : 0
      this.at++
    } while (depth > 0)

    return this.text.slice(start, this.at)
  }

  operator() {
    const match = this.text.slice(this.at, this.at + 6).match(/^(<{1,4}|=)(\*?)/)

    if (!match) {
      throw new Error(`unexpected ${this.text.slice(this.at, this.at + 40)}`)
    }

    this.at += match[0].length
    return [match[1], match[2] === '*']
  }

  word() {
    this.skip()
    let result = ''

    for (;;) {
      const character = this.peek()

      if (character === undefined || SPACE.test(character) || /[<=&/|#[]/.test(character)) {
        return result
      }

      if (character === "'") {
        const end = this.text.indexOf("'", this.at + 1)
        result += end === this.at + 1 ? "'" : this.text.slice(this.at + 1, end)
        this.at = end + 1
      } else {
        result += character
        this.at++
      }
    }
  }
}
