import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { argv, exit } from 'node:process'
import { pathToFileURL } from 'node:url'

const [, , ichor, acorn, ...paths] = argv
const { parse } = await import(pathToFileURL(acorn))

function parseReference(source) {
  for (const sourceType of ['script', 'module']) {
    try {
      return { sourceType, tree: parse(source, { ecmaVersion: 'latest', sourceType }) }
    } catch (error) {
      if (sourceType === 'module') {
        throw error
      }
    }
  }
}

function normalize(node) {
  if (node.type !== 'Literal') {
    return node
  }

  const { value, ...rest } = node

  if (node.bigint !== undefined) {
    return { ...rest, bigint: BigInt(node.bigint).toString() }
  }

  if (node.regex !== undefined || value === Infinity) {
    return { ...rest, value: null }
  }

  return node
}

function compare(expected, actual) {
  const pending = [[expected, actual, 'Program']]
  let nodes = 0

  while (pending.length > 0) {
    let [left, right, path] = pending.pop()

    if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
      if (left !== right) {
        return { nodes, difference: `${path}: expected ${JSON.stringify(left)}, found ${JSON.stringify(right)}` }
      }

      continue
    }

    if (left.type !== undefined) {
      nodes += 1
      left = normalize(left)
      right = normalize(right)
      path = `${path}<${left.type}@${left.start}>`.slice(-300)
    }

    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      pending.push([left[key], right[key], `${path}.${key}`])
    }
  }

  return { nodes }
}

let failed = false

for (const path of paths) {
  let reference

  try {
    reference = parseReference(readFileSync(path, 'utf8'))
  } catch (error) {
    console.log(`${path}: rejected by acorn: ${error.message}`)
    continue
  }

  const { sourceType, tree } = reference
  const flags = sourceType === 'module' ? ['--module'] : []

  try {
    const output = execFileSync(ichor, ['parse', ...flags, path], { encoding: 'utf8', maxBuffer: 2 ** 30, stdio: 'pipe' })
    const { nodes, difference } = compare(tree, JSON.parse(output))
    failed ||= difference !== undefined
    console.log(`${path}: ${difference ?? `${nodes} nodes match`}`)
  } catch (error) {
    failed = true
    console.log(`${path}: ${(error.stderr || error.message).slice(0, 500)}`)
  }
}

exit(failed ? 1 : 0)
