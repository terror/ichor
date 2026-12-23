import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const NARROW = -0x101
const SHORTER = -0x102
const SHORT = -0x103
const LONG = -0x104
const NUMERIC = 0x100
const DELTA = 0x10

const TYPES = [
  ['G', 0, SHORT, 1],
  ['G', 0, LONG, 4],
  ['G', 0, NARROW, 5],
  ['y', 1, NUMERIC, 1],
  ['Y', 1, NUMERIC + DELTA, 1],
  ['u', 1, NUMERIC + 2 * DELTA, 1],
  ['r', 1, NUMERIC + 3 * DELTA, 1],
  ['U', 1, SHORT, 1],
  ['U', 1, LONG, 4],
  ['U', 1, NARROW, 5],
  ['Q', 2, NUMERIC, 1],
  ['Q', 2, SHORT, 3],
  ['Q', 2, LONG, 4],
  ['Q', 2, NARROW, 5],
  ['q', 2, NUMERIC + DELTA, 1],
  ['q', 2, SHORT - DELTA, 3],
  ['q', 2, LONG - DELTA, 4],
  ['q', 2, NARROW - DELTA, 5],
  ['M', 3, NUMERIC, 1],
  ['M', 3, SHORT, 3],
  ['M', 3, LONG, 4],
  ['M', 3, NARROW, 5],
  ['L', 3, NUMERIC + DELTA, 1],
  ['L', 3, SHORT - DELTA, 3],
  ['L', 3, LONG - DELTA, 4],
  ['L', 3, NARROW - DELTA, 5],
  ['w', 4, NUMERIC, 1],
  ['W', 5, NUMERIC, 1],
  ['E', 6, SHORT, 1],
  ['E', 6, LONG, 4],
  ['E', 6, NARROW, 5],
  ['E', 6, SHORTER, 6],
  ['c', 6, NUMERIC + 2 * DELTA, 1],
  ['c', 6, SHORT - 2 * DELTA, 3],
  ['c', 6, LONG - 2 * DELTA, 4],
  ['c', 6, NARROW - 2 * DELTA, 5],
  ['c', 6, SHORTER - 2 * DELTA, 6],
  ['e', 6, NUMERIC + DELTA, 1],
  ['e', 6, SHORT - DELTA, 3],
  ['e', 6, LONG - DELTA, 4],
  ['e', 6, NARROW - DELTA, 5],
  ['e', 6, SHORTER - DELTA, 6],
  ['D', 7, NUMERIC, 1],
  ['F', 8, NUMERIC, 1],
  ['d', 9, NUMERIC, 1],
  ['g', 9, NUMERIC + DELTA, 1],
  ['a', 10, SHORT, 1],
  ['a', 10, LONG, 4],
  ['a', 10, NARROW, 5],
  ['b', 10, SHORT - DELTA, 1],
  ['b', 10, LONG - DELTA, 4],
  ['b', 10, NARROW - DELTA, 5],
  ['B', 10, SHORT - 3 * DELTA, 1],
  ['B', 10, LONG - 3 * DELTA, 4],
  ['B', 10, NARROW - 3 * DELTA, 5],
  ['H', 11, NUMERIC + 10 * DELTA, 1],
  ['k', 11, NUMERIC + 11 * DELTA, 1],
  ['h', 11, NUMERIC, 1],
  ['K', 11, NUMERIC + DELTA, 1],
  ['m', 12, NUMERIC, 1],
  ['s', 13, NUMERIC, 1],
  ['A', 13, NUMERIC + DELTA, 1],
  ['S', 14, NUMERIC, 1],
  ['v', 15, SHORT - 2 * DELTA, 1],
  ['v', 15, LONG - 2 * DELTA, 4],
  ['z', 15, SHORT, 1],
  ['z', 15, LONG, 4],
  ['Z', 15, NARROW - DELTA, 1],
  ['Z', 15, LONG - DELTA, 4],
  ['Z', 15, SHORT - DELTA, 5],
  ['O', 15, SHORT - DELTA, 1],
  ['O', 15, LONG - DELTA, 4],
  ['V', 15, SHORT - DELTA, 1],
  ['V', 15, SHORT - 2 * DELTA, 2],
  ['V', 15, LONG - DELTA - 1, 3],
  ['V', 15, LONG - DELTA - 2, 4],
  ['X', 15, NARROW - DELTA, 1],
  ['X', 15, SHORT - DELTA, 2],
  ['X', 15, LONG - DELTA, 4],
  ['x', 15, NARROW - DELTA, 1],
  ['x', 15, SHORT - DELTA, 2],
  ['x', 15, LONG - DELTA, 4],
]

const CANONICAL = ['G', 'y', 'Q', 'M', 'w', 'W', 'E', 'd', 'D', 'F', 'a', 'H', 'm', 's', 'S', 'v']

function runs(pattern) {
  return [...pattern.replace(/'[^']*'/g, ' ').matchAll(/([A-Za-z])\1*/g)].map(([run]) => run)
}

function skeletonOf(pattern) {
  const fields = new Map()

  for (const run of runs(pattern)) {
    const row = TYPES.filter(([letter, , , least]) => letter === run[0] && least <= run.length).at(-1)

    if (row !== undefined) {
      const [letter, field, type, least] = row
      fields.set(field, { text: run, base: letter.repeat(least), type: type > 0 ? type + run.length : type })
    }
  }

  if (fields.has(14) && fields.has(12) && !fields.has(13)) {
    fields.set(13, { text: 's', base: 's', type: NUMERIC + 1 })
  }

  if (fields.has(11)) {
    if ('hK'.includes(fields.get(11).text[0])) {
      if (!fields.has(10)) {
        fields.set(10, { text: 'a', base: 'a', type: SHORT })
      }
    } else {
      fields.delete(10)
    }
  }

  const sorted = [...fields].sort(([left], [right]) => left - right).map(([, field]) => field)

  return {
    text: sorted.map(({ text }) => text).join(''),
    base: sorted.map(({ base }) => base).join(''),
  }
}

function patternMap(styles, available) {
  const entries = []

  const add = (pattern, skeleton) => {
    const { text, base } = skeletonOf(skeleton ?? pattern)
    const specified = skeleton !== undefined
    const same = entries.find((entry) => entry.base === base)

    if (same !== undefined && !same.specified && !specified) {
      return
    }

    const twin = entries.find((entry) => entry.text === text)

    if (twin !== undefined) {
      if (specified && !twin.specified) {
        twin.pattern = pattern
        twin.specified = true
      }

      return
    }

    entries.push({ text, base, pattern, specified })
  }

  CANONICAL.forEach((pattern) => add(pattern))
  styles.forEach((pattern) => add(pattern))

  for (const skeleton of Object.keys(available).sort((left, right) => (left < right ? -1 : 1))) {
    if (/^[A-Za-z]+$/.test(skeleton)) {
      add(available[skeleton], skeleton)
    }
  }

  const slot = ({ base }) => (base[0] < 'a' ? base.charCodeAt(0) - 65 : base.charCodeAt(0) - 71)
  return entries.sort((left, right) => slot(left) - slot(right))
}

const PERIODS = ['midnight', 'am', 'noon', 'pm', 'morning1', 'morning2', 'afternoon1', 'afternoon2', 'evening1', 'evening2', 'night1', 'night2']

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const WIDTHS = { a: 'abbreviated', w: 'wide', n: 'narrow' }

const STYLES = ['full', 'long', 'medium', 'short']

const APPENDED = ['Era', 'Year', 'Quarter', 'Month', 'Week', 'Week', 'Day-Of-Week', 'Day', 'Day', 'Day', 'Hour', 'Hour', 'Minute', 'Second', 'Second', 'Timezone']

const SOURCES = {
  gregory: ['dates', 'gregorian'],
  buddhist: ['cal-buddhist', 'buddhist'],
  chinese: ['cal-chinese', 'chinese'],
  coptic: ['cal-coptic', 'coptic'],
  dangi: ['cal-dangi', 'dangi'],
  ethioaa: ['cal-ethiopic', 'ethiopic-amete-alem'],
  ethiopic: ['cal-ethiopic', 'ethiopic'],
  hebrew: ['cal-hebrew', 'hebrew'],
  indian: ['cal-indian', 'indian'],
  'islamic-civil': ['cal-islamic', 'islamic-civil'],
  'islamic-tbla': ['cal-islamic', 'islamic-tbla'],
  'islamic-umalqura': ['cal-islamic', 'islamic-umalqura'],
  japanese: ['cal-japanese', 'japanese'],
  persian: ['cal-persian', 'persian'],
  roc: ['cal-roc', 'roc'],
}

function join1(values) {
  const list = [...values].map((value) => value ?? '')

  if (list.some((value) => value.includes('|'))) {
    throw new Error(`unsupported separator in ${list}`)
  }

  return list.join('|')
}

const patternOf = (value) => (typeof value === 'string' ? value : value._value)

function formats(set, name, calendar, shared, glued, times = STYLES.map((style) => calendar.timeFormats[style])) {
  const dates = STYLES.map((style) => calendar.dateFormats[style])
  const glue = calendar.dateTimeFormats
  const at = glued === undefined ? glue : glued['dateTimeFormats-atTime'].standard
  const styles = STYLES.flatMap((_, i) => [patternOf(dates[i]), patternOf(times[i])])
  const { intervalFormatFallback, ...intervals } = glue.intervalFormats

  set(`f/${name}`, join1(patternMap(styles, glue.availableFormats).map(({ text, pattern, specified }) => `${specified ? '+' : '-'}${text}=${pattern}`)))

  set(`s/${name}`, join1([
    ...dates.map(patternOf),
    ...times.map(patternOf),
    ...STYLES.map((style) => shared.dateTimeFormats[style]),
    ...STYLES.map((style) => at[style]),
    ...APPENDED.map((field) => glue.appendItems[field]),
  ]))

  set(`o/${name}`, join1(dates.map((value) => value._numbers)))

  set(`v/${name}`, join1([
    intervalFormatFallback,
    ...Object.entries(intervals).flatMap(([skeleton, patterns]) =>
      Object.entries(patterns)
        .filter(([letter]) => letter.length === 1)
        .map(([letter, pattern]) => `${skeleton}/${letter}=${pattern}`),
    ),
  ]))
}

function monthNames(table) {
  const last = Math.max(...Object.keys(table).filter((key) => /^\d+$/.test(key)).map(Number))
  const names = Array.from({ length: last }, (_, i) => table[i + 1])
  return join1(table['7-yeartype-leap'] === undefined ? names : [...names, table['7-yeartype-leap']])
}

function names(set, name, calendar) {
  for (const [kind, context] of [['f', 'format'], ['s', 'stand-alone']]) {
    for (const [width, table] of Object.entries(WIDTHS)) {
      set(`m/${name}/${kind}${width}`, monthNames(calendar.months[context][table]))
    }
  }

  if (calendar.eras !== undefined) {
    for (const [width, table] of [['a', 'eraAbbr'], ['w', 'eraNames'], ['n', 'eraNarrow']]) {
      const eras = calendar.eras[table]
      const last = Math.max(...Object.keys(eras).filter((key) => /^\d+$/.test(key)).map(Number))
      set(`e/${name}/${width}`, join1(Array.from({ length: last + 1 }, (_, i) => eras[i])))
    }
  }

  if (calendar.monthPatterns !== undefined) {
    const { format, numeric } = calendar.monthPatterns
    const alone = calendar.monthPatterns['stand-alone']
    set(`mp/${name}`, join1([numeric.all.leap, format.abbreviated.leap, format.wide.leap, format.narrow.leap, alone.abbreviated.leap, alone.wide.leap, alone.narrow.leap]))
    set(`yn/${name}`, join1(Object.values(calendar.cyclicNameSets.years.format.abbreviated)))
  }
}

function common2(set, calendar) {
  for (const [kind, context] of [['f', 'format'], ['s', 'stand-alone']]) {
    for (const [width, table] of Object.entries({ ...WIDTHS, s: 'short' })) {
      set(`w/${kind}${width}`, join1(DAYS.map((day) => calendar.days[context][table][day])))
    }

    for (const [width, table] of Object.entries(WIDTHS)) {
      set(`q/${kind}${width}`, join1(PERIODS.map((period) => calendar.dayPeriods[context][table][period])))
    }
  }
}

function isoFormats(path) {
  const text = readFileSync(path, 'utf8')
  const start = text.indexOf('<calendar type="iso8601">')

  if (start === -1) {
    return undefined
  }

  const body = text.slice(start, text.indexOf('</calendar>', start)).replace(/<!--[\s\S]*?-->/g, '')
  const all = (expression) => [...body.matchAll(expression)]
  const lengths = (kind) =>
    Object.fromEntries(
      all(new RegExp(`<${kind}FormatLength type="(\\w+)">\\s*<${kind}Format>\\s*<pattern[^>]*>([^<]*)<`, 'g')).map(([, style, pattern]) => [style, pattern]),
    )

  return {
    dateFormats: lengths('date'),
    timeFormats: lengths('time'),
    dateTimeFormats: {
      ...lengths('dateTime'),
      availableFormats: Object.fromEntries(all(/<dateFormatItem id="(\w+)">([^<]*)</g).map(([, id, pattern]) => [id, pattern])),
      appendItems: Object.fromEntries(all(/<appendItem request="([\w-]+)">([^<]*)</g).map(([, id, pattern]) => [id, pattern])),
      intervalFormats: {
        ...Object.fromEntries(all(/<(intervalFormatFallback)>([^<]*)</g).map(([, id, pattern]) => [id, pattern])),
        ...Object.fromEntries(
          all(/<intervalFormatItem id="(\w+)">([\s\S]*?)<\/intervalFormatItem>/g).map(([, id, items]) => [
            id,
            Object.fromEntries([...items.matchAll(/<greatestDifference id="(\w)">([^<]*)</g)].map(([, letter, pattern]) => [letter, pattern])),
          ]),
        ),
      },
    },
  }
}

function merge(base, extra) {
  if (typeof base !== 'object' || typeof extra !== 'object') {
    return extra ?? base
  }

  return Object.fromEntries([...new Set([...Object.keys(base), ...Object.keys(extra)])].map((key) => [key, merge(base[key], extra[key])]))
}

export function dateSections(json, common, parent) {
  const sources = new Map()

  const dated = (locale, calendar) => {
    const path = join(common, `main/${locale.replaceAll('-', '_')}.xml`)

    if (!sources.has(path)) {
      sources.set(path, existsSync(path) ? readFileSync(path, 'utf8') : '')
    }

    const text = sources.get(path)
    const start = text.indexOf(`<calendar type="${calendar}">`)
    return start !== -1 && text.slice(start, text.indexOf('</calendar>', start)).includes('<dateFormats>')
  }

  const glued = (locale, kind) => {
    for (let name = locale; name !== 'root' && name !== 'und'; name = parent(name)) {
      const path = join(common, `main/${name.replaceAll('-', '_')}.xml`)
      const text = existsSync(path) ? readFileSync(path, 'utf8') : ''
      const start = text.indexOf(`<calendar type="${kind}">`)

      if (start !== -1 && text.slice(start, text.indexOf('</calendar>', start)).includes('<dateTimeFormat type="atTime">')) {
        return true
      }
    }

    return false
  }

  const lunar = (locale) => {
    for (let name = locale; name !== 'root' && name !== 'und'; name = parent(name)) {
      if (dated(name, 'chinese')) {
        return name
      }
    }

    return undefined
  }

  const main = (name, locale, file) => json(`cldr-${name}-full/main/${locale}/${file}.json`).main[locale].dates
  const root = isoFormats(join(common, 'main/root.xml'))
  const chinese = merge(root, isoFormats(join(common, 'main/zh.xml')))

  function calendars(locale, set) {
    const seen = new Map()

    const share = (key, value) => {
      const [section, name, ...rest] = key.split('/')
      const group = [section, ...rest, value].join('\n')

      if (seen.has(group)) {
        set(key, `@${seen.get(group)}`)
      } else {
        seen.set(group, name)
        set(key, value)
      }
    }

    const { gregorian } = main('dates', locale, 'ca-gregorian').calendars
    const joined = glued(locale, 'gregorian') ? gregorian : undefined
    const source = lunar(locale)
    const shared = source === undefined ? root : main('dates', source, 'ca-gregorian').calendars.gregorian
    const times = STYLES.map((style) => patternOf(shared.timeFormats[style]))

    for (const [name, [folder, kind]] of Object.entries(SOURCES)) {
      const calendar = main(folder, locale, `ca-${kind}`).calendars[kind]
      formats(share, name, calendar, gregorian, glued(locale, kind) ? calendar : joined, name === 'chinese' || name === 'dangi' ? times : undefined)
      names(share, name, calendar)

      if (name === 'gregory') {
        common2(set, calendar)
      }
    }

    formats(share, 'iso8601', locale === 'zh' || locale.startsWith('zh-') ? chinese : root, gregorian, joined)

    for (const suffix of ['fa', 'fw', 'fn', 'sa', 'sw', 'sn']) {
      set(`m/iso8601/${suffix}`, '@gregory')
    }

    for (const width of ['a', 'w', 'n']) {
      set(`e/iso8601/${width}`, '@gregory')
    }
  }

  function zones(locale, set) {
    const { timeZoneNames } = main('dates', locale, 'timeZoneNames')
    const { hourFormat, gmtFormat, gmtZeroFormat, regionFormat, fallbackFormat, zone, metazone } = timeZoneNames
    const words = ({ long = {}, short = {} }) => [long.generic, long.standard, long.daylight, short.generic, short.standard, short.daylight]

    set('tf', join1([...hourFormat.split(';'), gmtFormat, gmtZeroFormat, regionFormat, fallbackFormat]))

    const visit = (table, path) => {
      for (const [name, value] of Object.entries(table)) {
        if (value._type === 'zone' || value.exemplarCity !== undefined || value.long !== undefined || value.short !== undefined) {
          set(`tz/${path}${name}`, join1([value.exemplarCity, ...words(value)]))
        } else if (typeof value === 'object') {
          visit(value, `${path}${name}/`)
        }
      }
    }

    visit(zone ?? {}, '')

    for (const [name, value] of Object.entries(metazone ?? {})) {
      set(`tm/${name}`, join1(words(value)))
    }
  }

  return [calendars, zones]
}

export function zoneData(json, zones, put) {
  const { metaZones } = json('cldr-core/supplemental/metaZones.json').supplemental
  const { primaryZones } = json('cldr-core/supplemental/primaryZones.json').supplemental
  const { tz } = json('cldr-bcp47/bcp47/timezone.json').keyword.u
  const canonical = new Map()

  for (const { _alias } of Object.values(tz)) {
    const names = _alias?.split(' ') ?? []
    names.forEach((name) => canonical.set(name, names[0]))
  }

  for (const [name, target] of canonical) {
    if (name !== target) {
      put(`@q/${name}`, target)
    }
  }

  const minutes = (text) => String(Date.parse(`${text.replace(' ', 'T')}:00Z`) / 60_000)

  const visit = (table, path) => {
    for (const [name, value] of Object.entries(table)) {
      if (Array.isArray(value)) {
        put(
          `@y/${path}${name}`,
          value.map(({ usesMetazone: { _mzone, _from, _to } }) => [_mzone, _from ? minutes(_from) : '', _to ? minutes(_to) : ''].join(',')).join('|'),
        )
      } else {
        visit(value, `${path}${name}/`)
      }
    }
  }

  visit(metaZones.metazoneInfo.timezone, '')

  for (const { mapZone } of metaZones.metazones) {
    put(`@g/${mapZone._other}/${mapZone._territory}`, mapZone._type)
  }

  const listed = readFileSync(join(zones, 'zone.tab'), 'utf8')
    .split('\n')
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'))
    .map(([country, , name]) => [country, canonical.get(name) ?? name])

  for (const [country, name] of listed) {
    const single = new Set(listed.filter(([other]) => other === country).map(([, zone]) => zone)).size === 1
    const primary = single || (canonical.get(primaryZones[country]) ?? primaryZones[country]) === name
    put(`@j/${name}`, `${country}|${primary ? 1 : 0}`)
  }

  const { dayPeriodRuleSet } = json('cldr-core/supplemental/dayPeriods.json').supplemental

  for (const [language, rules] of Object.entries(dayPeriodRuleSet)) {
    put(
      `@x/${language}`,
      Object.entries(rules)
        .map(([name, { _at, _from, _before }]) => `${PERIODS.indexOf(name)}=${_at ? parseInt(_at) : `${parseInt(_from)}-${parseInt(_before)}`}`)
        .join('|'),
    )
  }
}
