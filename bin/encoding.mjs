const LIMIT = 0x110000

const everything = Array.from({ length: LIMIT }, (_, point) => (point >= 0xd800 && point < 0xe000 ? '' : String.fromCodePoint(point))).join('')

export function encode(numbers) {
  let result = ''

  for (let number of numbers) {
    if (!Number.isInteger(number) || number < 0) {
      throw new Error(`cannot encode ${number}`)
    }

    do {
      const digit = number % 32
      number = Math.floor(number / 32)
      const code = 48 + digit + (number > 0 ? 32 : 0)
      result += String.fromCharCode(code === 92 ? 112 : code)
    } while (number > 0)
  }

  return result
}

export function differences(sorted) {
  return sorted.map((value, i) => value - (i === 0 ? 0 : sorted[i - 1]))
}

export function ranges(expression) {
  const single = new RegExp(`^${expression}$`, 'u')
  const spans = []

  for (const match of everything.matchAll(new RegExp(`${expression}+`, 'gu'))) {
    const points = [...match[0]]
    const first = points[0].codePointAt(0)
    const last = points.at(-1).codePointAt(0)

    if (first < 0xd800 && last >= 0xe000) {
      spans.push([first, 0xd800], [0xe000, last + 1])
    } else {
      spans.push([first, last + 1])
    }
  }

  for (let point = 0xd800; point < 0xe000; point++) {
    if (single.test(String.fromCharCode(point))) {
      spans.push([point, point + 1])
    }
  }

  spans.sort((a, b) => a[0] - b[0])
  const result = []

  for (const [start, end] of spans) {
    if (result.at(-1) === start) {
      result[result.length - 1] = end
    } else {
      result.push(start, end)
    }
  }

  return differences(result)
}

export function encodeSequences(strings) {
  const sequences = strings.map((string) => [...string].map((character) => character.codePointAt(0)))

  sequences.sort((a, b) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] !== b[i]) {
        return a[i] - b[i]
      }
    }

    return a.length - b.length
  })

  const palette = [...new Set(sequences.flat())].sort((a, b) => a - b)
  const numbers = [palette.length, ...differences(palette), sequences.length]
  let previous = []

  for (const sequence of sequences) {
    let shared = 0

    while (shared < previous.length && previous[shared] === sequence[shared]) {
      shared++
    }

    numbers.push(shared, sequence.length - shared, ...sequence.slice(shared).map((point) => palette.indexOf(point)))
    previous = sequence
  }

  return encode(numbers)
}

export function text(name, value) {
  return `priv const ${name}: str = "${value}"\n`
}

export function block(name, values) {
  return `priv const ${name}: [str; ${values.length}] = [\n${values.map((value) => `  "${value}",\n`).join('')}]\n`
}
