import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { argv } from 'node:process'

const [, , source, output] = argv

const REGIONS = [
  'africa',
  'antarctica',
  'asia',
  'australasia',
  'europe',
  'northamerica',
  'southamerica',
  'etcetera',
  'backward',
  'backzone',
]

const scratch = mkdtempSync(join(tmpdir(), 'ichor-zones-'))

const text = execFileSync(
  'awk',
  [
    '-v',
    'DATAFORM=rearguard',
    '-v',
    'PACKRATDATA=backzone',
    '-v',
    'PACKRATLIST=zone.tab',
    '-v',
    'outfile=out.zi',
    '-f',
    'ziguard.awk',
    ...REGIONS,
  ],
  { cwd: source, encoding: 'utf8', maxBuffer: 1 << 26 },
)

writeFileSync(join(scratch, 'data.zi'), text)

execFileSync(join(source, 'zic'), ['-b', 'slim', '-d', join(scratch, 'zones'), join(scratch, 'data.zi')])

const listed = new Set(
  readFileSync(join(source, 'zone.tab'), 'utf8')
    .split('\n')
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t')[2]),
)

const links = new Map([['Atlantic/Jan_Mayen', 'Arctic/Longyearbyen']])
const names = new Set()

for (const line of text.split('\n')) {
  const zone = line.match(/^Zone\s+(\S+)/)
  const link = line.match(/^Link\s+(\S+)\s+(\S+)(?:\s+#=\s+(\S+))?/)

  if (zone) {
    names.add(zone[1])
  }

  if (link) {
    names.add(link[2])

    if (!links.has(link[2])) {
      links.set(link[2], link[3] ?? link[1])
    }
  }
}

function primary(name) {
  if (['Etc/UTC', 'Etc/GMT', 'GMT', 'UTC'].includes(name)) {
    return 'UTC'
  }

  return listed.has(name) || !links.has(name) ? name : primary(links.get(name))
}

function seconds(text) {
  const [hours, minutes = '0', rest = '0'] = text.replace(/^[+-]/, '').split(':')
  const value = Number(hours) * 3600 + Number(minutes) * 60 + Number(rest)
  return text.startsWith('-') ? -value : value
}

function rule(footer) {
  const match = footer.match(
    /^(?:<[^>]+>|[A-Za-z]+)([-+\d:]+)(?:(?:<[^>]+>|[A-Za-z]+)([-+\d:]+)?,M(\d+)\.(\d)\.(\d)(?:\/([-+\d:]+))?,M(\d+)\.(\d)\.(\d)(?:\/([-+\d:]+))?)?$/,
  )

  const standard = -seconds(match[1])

  if (match[3] === undefined) {
    return { standard, values: undefined }
  }

  const daylight = match[2] === undefined ? standard + 3600 : -seconds(match[2])

  return {
    standard,
    values: [
      standard,
      daylight,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      seconds(match[6] ?? '2'),
      Number(match[7]),
      Number(match[8]),
      Number(match[9]),
      seconds(match[10] ?? '2'),
    ],
  }
}

function change(year, month, week, day, time) {
  const first = Date.UTC(year, month - 1, 1) / 86_400_000
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const weekday = (((first + 4) % 7) + 7) % 7
  const target = 1 + ((day - weekday + 7) % 7) + (week - 1) * 7
  return (first + (target > length ? target - 7 : target) - 1) * 86_400 + time
}

function predict({ standard, values }, time) {
  if (values === undefined) {
    return pack(standard, false)
  }

  const [, daylight, ...changes] = values
  const year = new Date((time + standard) * 1000).getUTCFullYear()
  const start = change(year, ...changes.slice(0, 4)) - standard
  const end = change(year, ...changes.slice(4)) - daylight
  const inside = start < end ? time >= start && time < end : time >= start || time < end
  return inside ? pack(daylight, true) : pack(standard, false)
}

function pack(offset, daylight) {
  return Number(daylight) * 2 ** 18 + offset + 2 ** 17
}

function verify(name, complete, shifts, footer) {
  const last = shifts.at(-1)

  for (let i = 1; i < complete.length; i++) {
    const [start, value] = complete[i]
    const end = complete[i + 1]?.[0] ?? start + 1

    for (let time = start; time < end; time = Math.min(time + 30 * 86_400, end)) {
      for (const moment of [time, end - 1]) {
        const found =
          moment >= last[0] && footer.values !== undefined
            ? predict(footer, moment)
            : shifts.findLast((shift) => shift[0] <= moment)[1]

        if (found !== value) {
          throw new Error(`${name} has the wrong offset at ${new Date(moment * 1000).toISOString()}`)
        }
      }
    }
  }
}

function read(name) {
  const data = readFileSync(join(scratch, 'zones', name))
  const count = (start, index) => data.readUInt32BE(start + 20 + index * 4)

  const size =
    44 +
    count(0, 0) +
    count(0, 1) +
    count(0, 2) * 8 +
    count(0, 3) * 5 +
    count(0, 4) * 6 +
    count(0, 5)

  const times = count(size, 3)
  const types = count(size, 4)
  const start = size + 44
  const kinds = start + times * 9

  const kind = (index) =>
    pack(data.readInt32BE(kinds + index * 6), data[kinds + index * 6 + 4] === 1)

  const end =
    kinds + types * 6 + count(size, 5) + count(size, 2) * 12 + count(size, 1) + count(size, 0)

  const footer = rule(data.toString('latin1', end + 1, data.length - 1))
  const shifts = [[-(2 ** 33), kind(0)]]

  for (let i = 0; i < times; i++) {
    const value = kind(data[start + times * 8 + i])

    if (value !== shifts.at(-1)[1] || i === times - 1) {
      shifts.push([Number(data.readBigInt64BE(start + i * 8)), value])
    }
  }

  const steady = footer.values === undefined
  const complete = [...shifts]

  while (
    shifts.length > 1 &&
    predict(footer, shifts.at(-1)[0]) === shifts.at(-1)[1] &&
    predict(footer, shifts.at(-1)[0] - 1) === shifts.at(-2)[1] &&
    (steady ||
      (shifts.at(-1)[1] !== shifts.at(-2)[1] &&
        shifts.at(-1)[0] - shifts.at(-2)[0] < 300 * 86_400 &&
        predict(footer, shifts.at(-2)[0]) === shifts.at(-2)[1]))
  ) {
    shifts.pop()
  }

  verify(name, complete, shifts, footer)

  return { shifts: shifts.map(([time, value]) => time * 2 ** 19 + value), rule: footer.values }
}

const identifiers = ['UTC', ...[...names].filter((name) => name !== 'UTC').sort()]
const rules = [Array(10).fill(0)]
const shifts = []
const zones = []
const seen = new Map()

function intern(name) {
  const zone = read(name)
  const key = JSON.stringify(zone)

  if (!seen.has(key)) {
    const values = zone.rule ?? rules[0]
    const known = rules.findIndex((other) => other.join() === values.join())

    seen.set(key, zones.length)
    zones.push([shifts.length, zone.shifts.length, known === -1 ? rules.push(values) - 1 : known])
    shifts.push(...zone.shifts)
  }

  return seen.get(key)
}

function rows(values, width) {
  const lines = []

  for (let i = 0; i < values.length; i += width) {
    lines.push(`  ${values.slice(i, i + width).join(', ')},`)
  }

  return `[\n${lines.join('\n')}\n]\n`
}

const entries = identifiers.map(
  (name) => `("${name}", ${identifiers.indexOf(primary(name))}, ${intern(primary(name))})`,
)

const records = zones.map((zone) => `(${zone.join(', ')})`)
const changes = rules.map((values) => `[${values.join(', ')}]`)

writeFileSync(
  output,
  [
    'namespace ichor\n',
    `priv const ZONE_NAMES: [(str, u32, u32); ${entries.length}] = ${rows(entries, 1)}`,
    `priv const ZONE_DATA: [(u32, u32, u32); ${records.length}] = ${rows(records, 8)}`,
    `priv const ZONE_RULES: [[i64; 10]; ${changes.length}] = ${rows(changes, 1)}`,
    `priv const ZONE_SHIFTS: [i64; ${shifts.length}] = ${rows(shifts, 6)}`,
  ].join('\n'),
)
