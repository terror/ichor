import { readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'

const DAY = 24 * 60 * 60 * 1000

const [, , source, output] = argv

function days(year, month, day) {
  return Date.UTC(year, month - 1, day) / DAY
}

function read(name) {
  const text = readFileSync(`${source}/${name}.rs`, 'utf8')

  const rows =
    /new\((\d+), \[([ls, ]+)\](?:, (?:None|Some\((\d+)\)))?, gregorian\((\d+), (\d+), (\d+)\)\)/g

  return [...text.matchAll(rows)].map((match) => ({
    year: Number(match[1]),
    lengths: match[2]
      .split(', ')
      .reduce((mask, length, i) => mask | (Number(length === 'l') << i), 0),
    leap: Number(match[3] ?? 0),
    start: days(Number(match[4]), Number(match[5]), Number(match[6])),
  }))
}

function lunar(rows) {
  return rows.map(
    ({ year, lengths, leap, start }) => lengths | (leap << 13) | ((start - days(year, 1, 1)) << 17),
  )
}

function hijri(rows) {
  return rows.map(({ year, lengths, start }) => {
    const civil = -492148 + (year - 1) * 354 + Math.floor((3 + 11 * year) / 30)
    return lengths | ((start - civil + 1) << 17)
  })
}

function table(name, values) {
  const lines = []

  for (let i = 0; i < values.length; i += 12) {
    lines.push(`  ${values.slice(i, i + 12).join(', ')},`)
  }

  return `priv const ${name}: [u32; ${values.length}] = [\n${lines.join('\n')}\n]\n`
}

const early = read('qing_data')

writeFileSync(
  output,
  [
    'namespace ichor\n',
    table('CHINESE_YEARS', lunar([...early, ...read('china_data')])),
    table('KOREAN_YEARS', lunar([...early, ...read('korea_data')])),
    table('HIJRI_YEARS', hijri(read('ummalqura_data'))),
  ].join('\n'),
)
