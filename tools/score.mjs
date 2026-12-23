import { readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'

const [, , failures, output] = argv
const summary = readFileSync(failures, 'utf8').match(/^passed (\d+), failed (\d+), skipped (\d+)$/m)

if (!summary) {
  throw new Error(`No summary in ${failures}`)
}

const [passed, failed, skipped] = summary.slice(1).map(Number)
const score = Math.floor((passed / (passed + failed + skipped)) * 1000) / 10

writeFileSync(output, `${JSON.stringify({ schemaVersion: 1, label: 'test262', message: `${score.toFixed(1)}%`, color: 'e8bd58' }, null, 2)}\n`)
