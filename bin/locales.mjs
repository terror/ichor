import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv, exit } from 'node:process'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { collations as tailorings } from './collations.mjs'
import { dateSections, zoneData } from './dates.mjs'

const [, , packages, common, zones, output] = argv

const json = (path) => JSON.parse(readFileSync(join(packages, path), 'utf8'))
const supplemental = (name) => json(`cldr-core/supplemental/${name}.json`).supplemental

const CHUNK = 131_072
const SPAN = 1_000_000

const entries = new Map()

function put(key, value) {
  if (/[\t\n]/.test(key + value)) {
    throw new Error(`unsupported character in ${key}`)
  }

  entries.set(key, value)
}

function aliases() {
  const { alias } = supplemental('aliases').metadata

  const kinds = {
    l: alias.languageAlias,
    s: alias.scriptAlias,
    r: alias.territoryAlias,
    d: alias.subdivisionAlias,
    v: alias.variantAlias,
  }

  for (const [kind, table] of Object.entries(kinds)) {
    for (const [name, { _replacement }] of Object.entries(table)) {
      put(`@a/${kind}/${name.toLowerCase()}`, _replacement)
    }
  }

  const type = /^[a-z0-9]{3,8}(-[a-z0-9]{3,8})*$/

  for (const file of readdirSync(join(packages, 'cldr-bcp47/bcp47'))) {
    const { keyword } = json(`cldr-bcp47/bcp47/${file}`)

    for (const keys of Object.values(keyword ?? {})) {
      for (const [key, types] of Object.entries(keys)) {
        for (const [name, details] of Object.entries(types)) {
          if (typeof details !== 'object') {
            continue
          }

          const target = details._preferred ?? name

          for (const other of [name, ...(details._alias?.split(' ') ?? [])]) {
            const known = other.toLowerCase()

            if (known !== target && type.test(known)) {
              put(`@k/${key}/${known}`, target)
            }
          }
        }
      }
    }
  }
}

function likely() {
  for (const [name, value] of Object.entries(supplemental('likelySubtags').likelySubtags)) {
    put(`@l/${name.toLowerCase()}`, value)
  }
}

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

const HOURS = { H: 'h23', h: 'h12', K: 'h11', k: 'h24' }

const CALENDARS = [
  'buddhist',
  'chinese',
  'coptic',
  'dangi',
  'ethioaa',
  'ethiopic',
  'gregory',
  'hebrew',
  'indian',
  'islamic-civil',
  'islamic-tbla',
  'islamic-umalqura',
  'iso8601',
  'japanese',
  'persian',
  'roc',
]

function regions() {
  const { firstDay, minDays, weekendStart, weekendEnd } = supplemental('weekData').weekData

  const names = new Set(
    [firstDay, minDays, weekendStart, weekendEnd]
      .flatMap((table) => Object.keys(table))
      .filter((name) => /^(\d{3}|[A-Z]{2})$/.test(name)),
  )

  for (const region of names) {
    const start = DAYS.indexOf(weekendStart[region] ?? weekendStart['001'])
    const end = DAYS.indexOf(weekendEnd[region] ?? weekendEnd['001'])

    const weekend = DAYS.map((_, i) => i + 1).filter((day) =>
      start <= end ? day > start && day <= end + 1 : day > start || day <= end + 1,
    )

    put(
      `@w/${region}`,
      [
        DAYS.indexOf(firstDay[region] ?? firstDay['001']) + 1,
        minDays[region] ?? minDays['001'],
        weekend.join(''),
      ].join('|'),
    )
  }

  const preferences = supplemental('calendarPreferenceData').calendarPreferenceData

  for (const [region, calendars] of Object.entries(preferences)) {
    const known = calendars
      .map((name) => ({ gregorian: 'gregory', 'ethiopic-amete-alem': 'ethioaa' })[name] ?? name)
      .filter((name) => CALENDARS.includes(name))

    put(`@c/${region}`, known.join('|'))
  }

  for (const [name, { _allowed, _preferred }] of Object.entries(supplemental('timeData').timeData)) {
    const hours = [_preferred, ..._allowed.split(' ')].map((symbol) => HOURS[symbol[0]])
    put(`@h/${name.replace('_', '-')}`, [...new Set(hours)].join('|'))
  }

  const zone = readFileSync(join(zones, 'zone.tab'), 'utf8')
    .split('\n')
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'))

  for (const region of new Set(zone.map(([name]) => name))) {
    put(
      `@z/${region}`,
      zone
        .filter(([name]) => name === region)
        .map(([, , name]) => name)
        .sort()
        .join('|'),
    )
  }
}

function systems() {
  const { numberingSystems } = supplemental('numberingSystems')

  for (const [name, { _digits }] of Object.entries(numberingSystems)) {
    if (_digits) {
      put(`@n/${name}`, _digits)
    }
  }

  const { scriptMetadata } = json('cldr-core/scriptMetadata.json')

  for (const [script, { rtl }] of Object.entries(scriptMetadata)) {
    if (rtl !== 'UNKNOWN') {
      put(`@s/${script}`, rtl === 'YES' ? 'rtl' : 'ltr')
    }
  }
}

const likelySubtags = supplemental('likelySubtags').likelySubtags
const { parentLocale } = supplemental('parentLocales').parentLocales
const { defaultContent } = json('cldr-core/defaultContent.json')
const { full } = json('cldr-core/availableLocales.json').availableLocales

function parent(name) {
  if (parentLocale[name]) {
    return parentLocale[name]
  }

  return name.includes('-') ? name.slice(0, name.lastIndexOf('-')) : 'root'
}

const locales = new Set(full.filter((name) => name !== 'und'))

function available() {
  for (const locale of locales) {
    let ancestor = parent(locale)

    while (ancestor !== 'root' && !locales.has(ancestor)) {
      ancestor = parent(ancestor)
    }

    put(`@p/${locale}`, ancestor)
    put(`@i/${locale.toLowerCase()}`, locale)
  }

  for (const name of defaultContent) {
    let data = name

    while (data !== 'root' && !locales.has(data)) {
      data = parent(data)
    }

    const script = name.match(/-([A-Z][a-z]{3})(-|$)/)?.[1]

    const written = data.match(/-([A-Z][a-z]{3})(-|$)/)?.[1] ?? likelySubtags[data]?.split('-')[1]

    if (data !== 'root' && data !== 'und' && (!script || script === written)) {
      put(`@i/${name.toLowerCase()}`, data)
    }
  }

  for (const name of [...entries.keys()].filter((key) => /^@i\/[a-z]+-[a-z]{4}-[a-z0-9]+$/.test(key))) {
    const [language, script, region] = name.slice(3).split('-')
    const short = `${language}-${region}`

    const maximal =
      likelySubtags[`${language}-${region.toUpperCase()}`] ?? likelySubtags[language] ?? ''

    if (!entries.has(`@i/${short}`) && maximal.split('-')[1]?.toLowerCase() === script) {
      put(`@i/${short}`, entries.get(name))
    }
  }

  put('@i/zh-tw', 'zh-Hant')
}

function collations() {
  const { collations: parents } = supplemental('parentLocales').parentLocales
  const owners = { ...parents, 'zh-Hant': 'zh' }
  const types = new Map([['und', []]])

  for (const [name, value] of tailorings(common)) {
    put(`@u/${name}`, value)
    const [locale, type] = name.split('/')

    if (type !== undefined && !types.has(locale)) {
      types.set(locale, [])
    }

    if (type !== undefined && type !== 'search' && type !== 'standard') {
      types.get(locale).push(type)
    }
  }

  for (const file of readdirSync(join(common, 'collation'))) {
    const standard = readFileSync(join(common, 'collation', file), 'utf8').match(/<defaultCollation>(\w+)<\/defaultCollation>/)?.[1]

    if (standard !== undefined && standard !== 'standard') {
      put(`@v/${file.replace('.xml', '').replaceAll('_', '-')}`, standard)
    }
  }

  for (const [locale, owner] of Object.entries(owners)) {
    put(`@r/${locale}`, owner)
    types.set(locale, [...(types.get(locale) ?? []), ...(types.get(owner) ?? [])])
  }

  for (const [locale, names] of types) {
    put(`@o/${locale}`, [...new Set(['emoji', 'eor', ...names])].sort().join('|'))
  }
}

const PLURALS = ['0', '1', 'zero', 'one', 'two', 'few', 'many', 'other']

const UNITS = [
  'acre',
  'bit',
  'byte',
  'celsius',
  'centimeter',
  'day',
  'degree',
  'fahrenheit',
  'fluid-ounce',
  'foot',
  'gallon',
  'gigabit',
  'gigabyte',
  'gram',
  'hectare',
  'hour',
  'inch',
  'kilobit',
  'kilobyte',
  'kilogram',
  'kilometer',
  'liter',
  'megabit',
  'megabyte',
  'meter',
  'microsecond',
  'mile',
  'mile-scandinavian',
  'milliliter',
  'millimeter',
  'millisecond',
  'minute',
  'month',
  'nanosecond',
  'ounce',
  'percent',
  'petabyte',
  'pound',
  'second',
  'stone',
  'terabit',
  'terabyte',
  'week',
  'yard',
  'year',
]

const main = (name, locale, file) => json(`cldr-${name}-full/main/${locale}/${file}.json`).main[locale]

function fields(...values) {
  for (const value of values) {
    if (/[|=]/.test(value) && !/^-?\w+=[^|=]*$/.test(value)) {
      throw new Error(`unsupported field ${value}`)
    }
  }

  return values.join('|')
}

function plurals(table, prefix, suffix = '') {
  const other = table[`${prefix}other${suffix}`]

  return PLURALS.filter((name) => {
    const value = table[`${prefix}${name}${suffix}`]
    return value !== undefined && (name === 'other' || value !== other)
  }).map((name) => `${name}=${table[`${prefix}${name}${suffix}`]}`)
}

function numbers(locale, set) {
  const { numbers } = main('numbers', locale, 'numbers')

  set('nu', numbers.defaultNumberingSystem)
  set('nn', numbers.otherNumberingSystems.native)
  set('mg', numbers.minimumGroupingDigits)

  const { numberingSystems } = supplemental('numberingSystems')

  for (const system of Object.keys(numberingSystems)) {
    const symbols = numbers[`symbols-numberSystem-${system}`]

    if (!symbols || !numberingSystems[system]._digits) {
      continue
    }

    set(
      `y/${system}`,
      fields(
        symbols.decimal,
        symbols.group,
        symbols.plusSign,
        symbols.minusSign,
        symbols.percentSign,
        symbols.approximatelySign,
        symbols.exponential,
        symbols.infinity,
        symbols.nan,
        symbols.timeSeparator,
        symbols.currencyDecimal ?? symbols.decimal,
        symbols.currencyGroup ?? symbols.group,
      ),
    )

    const decimal = numbers[`decimalFormats-numberSystem-${system}`]
    const currency = numbers[`currencyFormats-numberSystem-${system}`]

    set(
      `d/${system}`,
      fields(
        decimal.standard,
        numbers[`percentFormats-numberSystem-${system}`].standard,
        currency.standard,
        currency.accounting,
        numbers[`miscPatterns-numberSystem-${system}`].range,
      ),
    )

    if (system === 'latn') {
      set('a', fields(...plurals(currency, 'unitPattern-count-')))
    }

    const compact = {
      s: decimal.short?.decimalFormat,
      l: decimal.long?.decimalFormat,
      c: currency.short?.standard,
    }

    for (const [kind, table] of Object.entries(compact)) {
      for (let magnitude = 3; magnitude < 20; magnitude++) {
        const patterns = plurals(table ?? {}, `1${'0'.repeat(magnitude)}-count-`)

        if (patterns.length > 0) {
          set(`${kind}/${system}/${String(magnitude).padStart(2, '0')}`, fields(...patterns))
        }
      }
    }
  }

  const { currencies } = main('numbers', locale, 'currencies').numbers

  for (const [code, currency] of Object.entries(currencies)) {
    set(
      `$/${code}`,
      fields(
        currency.symbol ?? code,
        currency['symbol-alt-narrow'] ?? currency.symbol ?? code,
        currency.displayName ?? code,
        ...plurals(currency, 'displayName-count-'),
      ),
    )
  }

  const { units } = main('units', locale, 'units')

  for (const width of ['long', 'short', 'narrow']) {
    const table = units[width]

    set(`u/${width}/per`, table.per.compoundUnitPattern)

    for (const [name, unit] of Object.entries(table)) {
      const simple = name.replace(/^[a-z]+-/, '')

      if (UNITS.includes(simple) || simple.split('-per-').every((part) => UNITS.includes(part))) {
        set(
          `u/${width}/${simple}`,
          fields(unit.perUnitPattern ?? '', unit.displayName ?? '', ...plurals(unit, 'unitPattern-count-')),
        )
      }
    }
  }
}

function durations(locale, set) {
  const { units } = main('units', locale, 'units')
  set('hms', units['durationUnit-type-hms'].durationUnitPattern)
}

const FIELDS = { era: 'era', year: 'year', quarter: 'quarter', month: 'month', week: 'weekOfYear', weekday: 'weekday', day: 'day', dayperiod: 'dayPeriod', hour: 'hour', minute: 'minute', second: 'second', zone: 'timeZoneName' }

const CALENDAR_CODES = { gregorian: 'gregory', 'ethiopic-amete-alem': 'ethioaa' }

function names(locale, set) {
  const read = (file) => (existsSync(join(packages, `cldr-localenames-full/main/${locale}/${file}.json`)) ? main('localenames', locale, file).localeDisplayNames : { [file]: {} })

  const each = (prefix, table, short, full) => {
    for (const [name, value] of Object.entries(table)) {
      const [code, alternative] = name.split('-alt-')

      if (alternative === undefined && !/-menu/.test(code) && value !== code) {
        set(`${prefix}/${code}`, value)
      } else if (alternative === short) {
        set(`${prefix}/${code}/short`, value)
      } else if (alternative === full) {
        set(`${prefix}/${code}/full`, value)
      }
    }
  }

  each('nl', read('languages').languages, 'short')
  each('ns', read('scripts').scripts, 'short', 'stand-alone')
  each('nr', read('territories').territories, 'short')
  each('nv', read('variants').variants)

  const { localeDisplayPattern = { localePattern: '{0} ({1})', localeSeparator: '{0}, {1}' }, types } = read('localeDisplayNames')
  set('np', fields(`pattern=${localeDisplayPattern.localePattern}`, `separator=${localeDisplayPattern.localeSeparator}`))

  for (const [name, value] of Object.entries(types?.calendar ?? {})) {
    if (!/(^|-)core$|-alt-/.test(name)) {
      set(`nc/${CALENDAR_CODES[name] ?? name}`, value)
    }
  }

  const { fields: units } = main('dates', locale, 'dateFields').dates

  for (const [name, field] of Object.entries(FIELDS)) {
    set(`nf/${field}/long`, units[name].displayName)
    set(`nf/${field}/short`, units[`${name}-short`].displayName)
    set(`nf/${field}/narrow`, units[`${name}-narrow`].displayName)
  }
}

function rules(table) {
  return PLURALS.filter((name) => name !== 'other' && table?.[`pluralRule-count-${name}`])
    .map((name) => `${name}:${table[`pluralRule-count-${name}`].split('@')[0].trim()}`)
    .join('|')
}

function symbols() {
  const root = readFileSync(join(common, 'main/root.xml'), 'utf8')

  for (const [, system, body] of root.matchAll(/<symbols numberSystem="(\w+)">([^]*?)<\/symbols>/g)) {
    const read = (name) => body.match(new RegExp(`<${name}>(.*?)</${name}>`))?.[1]

    if (system !== 'latn' && read('decimal')) {
      put(
        `und/y/${system}`,
        fields(
          read('decimal'),
          read('group'),
          read('plusSign'),
          read('minusSign'),
          read('percentSign'),
          read('approximatelySign'),
          read('exponential'),
          read('infinity'),
          read('nan'),
          read('timeSeparator'),
          read('decimal'),
          read('group'),
        ),
      )
    }
  }
}

const PATTERNS = { percent: '', currency: ' type="standard"', accounting: ' type="accounting"' }

const sheet = (locale) => {
  const path = join(common, 'main', `${locale === 'und' ? 'root' : locale.replaceAll('-', '_')}.xml`)
  return existsSync(path) ? readFileSync(path, 'utf8') : ''
}

const SYMBOLS = ['decimal', 'group', 'plusSign', 'minusSign', 'percentSign', 'approximatelySign', 'exponential', 'infinity', 'nan', 'timeSeparator', 'currencyDecimal', 'currencyGroup']

function signs(text) {
  const systems = new Map()

  for (const [, system, body] of text.matchAll(/<symbols numberSystem="(\w+)">([^]*?)<\/symbols>/g)) {
    const found = SYMBOLS.map((name) => [name, body.match(new RegExp(`<${name}(?: draft="\\w+")?>(.*?)</${name}>`))?.[1]]).filter(([, value]) => value !== undefined && value !== '↑↑↑')

    if (found.length > 0) {
      systems.set(system, Object.fromEntries(found))
    }
  }

  return systems
}

function explicit(text) {
  const systems = new Map()

  for (const [name, type] of Object.entries(PATTERNS)) {
    const element = name === 'percent' ? 'percent' : 'currency'

    for (const [, system, body] of text.matchAll(new RegExp(`<${element}Formats numberSystem="(\\w+)">([^]*?)</${element}Formats>`, 'g'))) {
      const pattern = body.match(new RegExp(`<${element}Format${type}>\\s*<pattern(?: draft="\\w+")?>(.*?)</pattern>`))?.[1]

      if (pattern !== undefined && !pattern.includes('↑')) {
        systems.set(system, { ...systems.get(system), [name]: pattern })
      }
    }
  }

  return systems
}

const rooted = explicit(sheet('und'))
const marked = signs(sheet('und'))

function patterns(locale, set) {
  const { numbers } = main('numbers', locale, 'numbers')
  const { standard, accounting } = numbers['currencyFormats-numberSystem-latn']

  for (const [system, found] of signs(sheet(locale))) {
    if (numbers[`symbols-numberSystem-${system}`] === undefined) {
      const symbols = { ...numbers['symbols-numberSystem-latn'], ...marked.get(system), ...found }
      set(`y/${system}`, fields(...SYMBOLS.map((name) => symbols[name] ?? symbols[name === 'currencyDecimal' ? 'decimal' : 'group'])))
    }
  }

  const latin = { percent: numbers['percentFormats-numberSystem-latn'].standard, currency: standard, accounting }

  for (const [system, found] of explicit(sheet(locale))) {
    if (numbers[`percentFormats-numberSystem-${system}`] === undefined) {
      const { percent, currency, accounting } = { ...latin, ...rooted.get(system), ...found }
      set(`e/${system}`, fields(percent, currency, found.accounting ?? (found.currency ? currency : accounting), numbers['miscPatterns-numberSystem-latn'].range))
    }
  }
}

const cardinals = supplemental('plurals')['plurals-type-cardinal']
const ordinals = supplemental('ordinals')['plurals-type-ordinal']
const ranges = supplemental('pluralRanges').plurals

function grammar(locale, set) {
  const pick = (table) => table[locale] ?? table[locale.split('-')[0]]

  set('pl', rules(pick(cardinals)))
  set('po', rules(pick(ordinals)))

  set(
    'pr',
    Object.entries(pick(ranges) ?? {})
      .map(([name, value]) => name.replace(/^pluralRange-start-(\w+)-end-(\w+)$/, `$1:$2:${value}`))
      .join('|'),
  )
}

const RELATIVE_UNITS = ['second', 'minute', 'hour', 'day', 'week', 'month', 'quarter', 'year']

const WIDTHS = { long: '', short: '-short', narrow: '-narrow' }

function relative(locale, set) {
  const { fields: table } = main('dates', locale, 'dateFields').dates

  for (const [width, suffix] of Object.entries(WIDTHS)) {
    for (const unit of RELATIVE_UNITS) {
      const field = table[`${unit}${suffix}`]
      const words = []

      for (const [key, value] of Object.entries(field)) {
        const match = key.match(/^relative-type-(-?\d)$/)

        if (match) {
          words.push(`${match[1]}=${value}`)
        }
      }

      set(`r/${width}/${unit}/a`, fields(...words.sort()))

      for (const direction of ['past', 'future']) {
        const patterns = field[`relativeTime-type-${direction}`]

        if (patterns) {
          set(`r/${width}/${unit}/${direction}`, fields(...plurals(patterns, 'relativeTimePattern-count-')))
        }
      }
    }
  }
}

const LISTS = { conjunction: 'standard', disjunction: 'or', unit: 'unit' }

function lists(locale, set) {
  const { listPatterns } = main('misc', locale, 'listPatterns')

  for (const [type, name] of Object.entries(LISTS)) {
    for (const [width, suffix] of Object.entries(WIDTHS)) {
      const list = listPatterns[`listPattern-type-${name}${suffix}`]

      if (list) {
        set(`i/${type}/${width}`, fields(list[2], list.start, list.middle, list.end))
      }
    }
  }
}

function currencies() {
  const { fractions } = supplemental('currencyData').currencyData

  for (const code of Object.keys(main('numbers', 'en', 'currencies').numbers.currencies)) {
    put(`@m/${code}`, (fractions[code] ?? fractions.DEFAULT)._digits)
  }
}

function perLocale() {
  const sections = [numbers, patterns, grammar, durations, relative, lists, names, ...dateSections(json, common, parent)]
  const values = new Map([['und', new Map()]])

  for (const locale of ['und', ...locales]) {
    const own = new Map()
    values.set(locale, own)

    for (const section of sections) {
      section(locale, (key, value) => own.set(key, value))
    }
  }

  const inherited = (locale, key) => {
    let current = locale

    while (current !== 'root') {
      const value = values.get(current)?.get(key)

      if (value !== undefined) {
        return value
      }

      current = parent(current)
    }

    return values.get('und').get(key)
  }

  for (const [locale, own] of values) {
    for (const [key, value] of own) {
      if (locale === 'und' || inherited(parent(locale), key) !== value) {
        put(`${locale}/${key}`, value)
      }
    }
  }
}

aliases()
likely()
currencies()
perLocale()
symbols()
regions()
systems()
available()
collations()
zoneData(json, zones, put)

const lines = [...entries]
  .map(([key, value]) => Buffer.from(`${key}\t${value}\n`))
  .sort((left, right) => Buffer.compare(left, right))

const chunks = []
let size = Infinity

for (const line of lines) {
  if (size + line.length > CHUNK) {
    chunks.push([])
    size = 0
  }

  chunks.at(-1).push(line)
  size += line.length
}

const quote = (part) =>
  Buffer.concat(part)
    .toString('utf8')
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('$', '$$$$')
    .replaceAll('\t', '\\t')
    .replaceAll('\n', '\\n')

const english = lines.filter((line) => {
  const [owner, name] = line.toString('utf8').split(/[/\t]/)

  if (['@i', '@p'].includes(owner)) {
    return /^en(-|$)/.test(name)
  }

  return !['@o', '@r', '@u', '@v'].includes(owner) && /^(@|und$|en(-|$))/.test(owner)
})

writeFileSync(join(output, 'english.blood'), `namespace ichor.locales\n\npub const ENGLISH: str = "${quote(english)}"\n`)

const spans = []

function septets(bytes) {
  const result = Buffer.alloc(Math.ceil((bytes.length * 8) / 7))
  let buffer = 0
  let bits = 0
  let at = 0

  for (const byte of bytes) {
    buffer |= byte << bits
    bits += 8

    while (bits >= 7) {
      result[at++] = buffer & 127
      buffer >>= 7
      bits -= 7
    }
  }

  if (bits > 0) {
    result[at++] = buffer
  }

  return result.subarray(0, at)
}

const escaped = (bytes) =>
  Array.from(bytes, (byte) => {
    const character = String.fromCharCode(byte)

    if ('"\\'.includes(character)) {
      return `\\${character}`
    }

    if (character === '$') {
      return '$$'
    }

    return byte >= 0x20 && byte < 0x7f ? character : `\\x${byte.toString(16).padStart(2, '0')}`
  }).join('')

function present() {
  const constants = readdirSync(output)
    .filter((name) => /^span_\d+\.blood$/.test(name))
    .flatMap((name) => [...readFileSync(join(output, name), 'utf8').matchAll(/^priv const CHUNK_(\d+): str = "(.*)"$/gm)])
    .sort((left, right) => left[1] - right[1])

  return constants.map(([, , text]) => {
    const packed = text.replace(/\\x([0-9a-f]{2})|\\(.)|\$\$/g, (match, code, character) =>
      code ? String.fromCharCode(parseInt(code, 16)) : (character ?? '$'),
    )

    const bytes = []
    let buffer = 0
    let bits = 0

    for (const character of packed) {
      buffer |= character.charCodeAt(0) << bits
      bits += 7

      if (bits >= 8) {
        bytes.push(buffer & 255)
        buffer >>= 8
        bits -= 8
      }
    }

    return inflateRawSync(Buffer.from(bytes))
  })
}

const existing = present()

if (existing.length === chunks.length && existing.every((text, i) => text.equals(Buffer.concat(chunks[i])))) {
  console.log('locale data is unchanged')
  exit()
}

const records = chunks.map((chunk, i) => {
  const text = Buffer.concat(chunk)
  const packed = septets(deflateRawSync(text, { level: 9, memLevel: 9 }))

  if (spans.length === 0 || spans.at(-1).size + packed.length > SPAN) {
    spans.push({ size: 0, constants: [] })
  }

  spans.at(-1).size += packed.length
  spans.at(-1).constants.push(`priv const CHUNK_${i}: str = "${escaped(packed)}"`)

  const key = quote([Buffer.from(chunk[0].toString('utf8').split('\t')[0])])
  return `("${key}", CHUNK_${i}.clone(), ${text.length})`
})

for (const file of readdirSync(output).filter((name) => /^(part|span)_\d+\.blood$/.test(name))) {
  rmSync(join(output, file))
}

spans.forEach(({ constants }, i) => {
  writeFileSync(join(output, `span_${i}.blood`), `namespace ichor.locales\n\n${constants.join('\n')}\n`)
})

writeFileSync(
  join(output, 'chunks.blood'),
  `namespace ichor.locales\n\npub fn chunks() -> Vec<(str, str, u64)> {\n  [\n${records.map((record) => `    ${record},`).join('\n')}\n  ]\n}\n`,
)

console.log(entries.size, Buffer.concat(lines).length, chunks.length, spans.reduce((sum, { size }) => sum + size, 0))
