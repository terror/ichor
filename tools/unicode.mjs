import { writeFileSync } from 'node:fs'
import { argv, versions } from 'node:process'

const LIMIT = 0x110000

function boundaries(expression) {
  const result = []
  let inside = false

  for (let point = 0; point < LIMIT; point++) {
    const matched = expression.test(String.fromCodePoint(point))

    if (matched !== inside) {
      result.push(point)
      inside = matched
    }
  }

  if (inside) {
    result.push(LIMIT)
  }

  return result
}

function table(name, values) {
  const lines = []

  for (let i = 0; i < values.length; i += 12) {
    lines.push(`    ${values.slice(i, i + 12).join(', ')},`)
  }

  return `priv const ${name}: [u32; ${values.length}] = [\n${lines.join('\n')}\n]\n`
}

const [, , output] = argv

writeFileSync(
  output,
  [
    'namespace ichor.syntax\n',
    `pub const UNICODE_VERSION: str = "${versions.unicode}"\n`,
    table('ID_START', boundaries(/^\p{ID_Start}$/u)),
    table('ID_CONTINUE', boundaries(/^\p{ID_Continue}$/u)),
  ].join('\n'),
)
