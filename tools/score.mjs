import { readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'

const [, , failures, output] = argv
const summary = readFileSync(failures, 'utf8').match(/^passed (\d+), failed (\d+), skipped (\d+)$/m)

if (!summary) {
  throw new Error(`No summary in ${failures}`)
}

const [passed, failed, skipped] = summary.slice(1).map(Number)
const total = passed + failed + skipped
const message = [passed, total].map((count) => count.toLocaleString('en-US')).join('/')

writeFileSync(output, `${JSON.stringify({ schemaVersion: 1, label: 'test262', message, color: 'e8bd58' }, null, 2)}\n`)
