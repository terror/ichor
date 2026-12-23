import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv } from 'node:process'

const [, , packages, common, zones, output] = argv

const json = (path) => JSON.parse(readFileSync(join(packages, path), 'utf8'))
const supplemental = (name) => json(`cldr-core/supplemental/${name}.json`).supplemental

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
const { effectiveCoverageLevels } = json('cldr-core/coverageLevels.json')
const { defaultContent } = json('cldr-core/defaultContent.json')
const { full } = json('cldr-core/availableLocales.json').availableLocales

function parent(name) {
  if (parentLocale[name]) {
    return parentLocale[name]
  }

  return name.includes('-') ? name.slice(0, name.lastIndexOf('-')) : 'root'
}

const locales = new Set()

for (const name of full) {
  const covered = [name, ...defaultContent.filter((other) => other.startsWith(`${name}-`))]

  if (covered.some((other) => effectiveCoverageLevels[other])) {
    for (let locale = name; locale !== 'root'; locale = parent(locale)) {
      if (full.includes(locale)) {
        locales.add(locale)
      }
    }
  }
}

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
  for (const file of readdirSync(join(common, 'collation'))) {
    const text = readFileSync(join(common, 'collation', file), 'utf8')

    const types = [...text.matchAll(/<collation type=["']([\w-]+)["']/g)]
      .map((match) => match[1])
      .map((name) => ({ phonebook: 'phonebk', traditional: 'trad', dictionary: 'dict' })[name] ?? name)
      .filter((name) => !/^private-|^search|^standard$/.test(name))

    const locale = file.replace('.xml', '').replaceAll('_', '-')
    put(`@o/${locale === 'root' ? 'und' : locale}`, [...new Set(['emoji', 'eor', ...types])].sort().join('|'))
  }
}

aliases()
likely()
regions()
systems()
available()
collations()

const lines = [...entries]
  .map(([key, value]) => Buffer.from(`${key}\t${value}\n`))
  .sort((left, right) => Buffer.compare(left, right))

const text = Buffer.concat(lines)
  .toString('utf8')
  .replaceAll('\\', '\\\\')
  .replaceAll('"', '\\"')
  .replaceAll('$', '$$$$')
  .replaceAll('\t', '\\t')
  .replaceAll('\n', '\\n')

writeFileSync(output, `namespace ichor.locales\n\npub const DATA: str = "${text}"\n`)

console.log(entries.size, Buffer.concat(lines).length)
