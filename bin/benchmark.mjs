import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { argv, env, exit } from 'node:process'

const PROGRAMS = [
  ['richards'],
  ['deltablue'],
  ['crypto'],
  ['raytrace'],
  ['earley-boyer'],
  ['regexp'],
  ['splay'],
  ['navier-stokes'],
  ['pdfjs'],
  ['mandreel'],
  ['gbemu-part1', 'gbemu-part2'],
  ['code-load'],
  ['box2d'],
  ['typescript', 'typescript-input', 'typescript-compiler'],
]

const RUNNER = `
BenchmarkSuite.config.doWarmup = undefined
BenchmarkSuite.config.doDeterministic = undefined
BenchmarkSuite.RunSuites({
  NotifyResult: (name, score) => (globalThis.print ?? console.log)('RESULT ' + name + ' ' + score),
  NotifyError: (name, error) => (globalThis.print ?? console.log)('ERROR ' + name + ' ' + error),
  NotifyScore: () => {},
})
`

const [, , root, runs, minimum, ...commands] = argv
const engines = commands.map((command) => {
  const at = command.indexOf('=')
  const [program, ...rest] = command.slice(at + 1).split(' ')
  return { name: command.slice(0, at), program, rest, scores: new Map() }
})

const mean = (values) => Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length)
const directory = mkdtempSync(join(tmpdir(), 'benchmark-'))

try {
  for (const files of PROGRAMS) {
    const path = join(directory, `${files[0]}.js`)
    const sources = ['base', ...files].map((file) => readFileSync(join(root, `${file}.js`), 'utf8'))
    writeFileSync(path, [...sources, RUNNER].join('\n;'))

    for (let run = 0; run < Number(runs); run++) {
      for (const { name, program, rest, scores } of engines) {
        const { stdout, stderr } = spawnSync(program, [...rest, path], { encoding: 'utf8', timeout: 120000 })
        const results = [...(stdout ?? '').matchAll(/^RESULT (\S+) ([\d.]+)$/gm)]

        if (results.length === 0 && Number(minimum) === 0) {
          console.error(`${name} did not finish ${files[0]}: ${`${stdout}${stderr}`.slice(0, 300)}`)
          continue
        }

        if (results.length === 0) {
          throw new Error(`${name} did not finish ${files[0]}: ${stdout}${stderr}`)
        }

        for (const [, benchmark, score] of results) {
          scores.set(benchmark, Math.max(scores.get(benchmark) ?? 0, Number(score)))
        }
      }
    }
  }
} finally {
  rmSync(directory, { recursive: true })
}

const benchmarks = [...new Set(engines.flatMap(({ scores }) => [...scores.keys()]))]
const row = (cells) => `| ${cells.join(' | ')} |`

console.log(row(['', ...engines.map(({ name }) => name)]))
console.log(row(['---', ...engines.map(() => '---:')]))

for (const benchmark of benchmarks) {
  console.log(row([benchmark, ...engines.map(({ scores }) => Math.round(scores.get(benchmark) ?? 0) || 'none')]))
}

const means = engines.map(({ scores }) => (scores.size === benchmarks.length ? mean([...scores.values()]) : 0))
console.log(row(['Mean', ...means.map((value) => Math.round(value) || 'none')]))

if (env.RESULTS !== undefined) {
  const results = engines.map(({ name, scores }, i) => [
    name,
    { ...(means[i] > 0 && { overall: Math.round(means[i]) }), tests: Object.fromEntries(scores) },
  ])

  writeFileSync(env.RESULTS, `${JSON.stringify(Object.fromEntries(results), null, 2)}\n`)
}

if (Number(minimum) > 0) {
  const [previous, current] = engines
  const slower = benchmarks.filter((benchmark) => current.scores.get(benchmark) < previous.scores.get(benchmark) * (minimum - 0.1))

  if (means[1] < means[0] * minimum || slower.length > 0) {
    console.error(`error: ${current.name} is slower than ${previous.name}${slower.length > 0 ? `: ${slower.join(', ')}` : ''}`)
    exit(1)
  }
}
