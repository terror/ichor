if (SEED === 0) { console.log('programs') } else (async () => {
let state = Math.imul(SEED ^ SEED / 2 ** 32, 0x9e3779b1)
function random() {
  state = state + 0x6d2b79f5 | 0
  let x = Math.imul(state ^ state >>> 15, 1 | state)
  x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x
  return (x ^ x >>> 14) >>> 0
}
const below = (n) => random() % n
const chance = (percent) => below(100) < percent
const pick = (list) => list[below(list.length)]
const many = (low, high, make) => Array.from({ length: low + below(high - low + 1) }, make)

const NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
const KEYS = ['x', 'y', 'z', '0', '1', 'length', 'name', 'constructor', 'toString']
const LITERALS = ['0', '1', '2', '-1', '3.5', 'NaN', '-0', '10n', '0n', "''", "'x'", "'10'", "'yz'", 'true', 'false', 'null', 'undefined', 'Symbol.iterator', '1e21', '/x/g', '[]', '({})']
const BINARY = ['+', '-', '*', '/', '%', '**', '&', '|', '^', '<<', '>>', '>>>', '<', '>', '<=', '>=', '==', '!=', '===', '!==', ',', '&&', '||']
const ASSIGN = ['=', '=', '=', '+=', '-=', '*=', '|=', '**=', '&&=', '||=', '??=', '>>>=']

delete Error.stackTraceLimit
Object.defineProperty(globalThis, Symbol.toStringTag, { value: 'global', configurable: true })
const { toString: sourceOf } = Function.prototype
Function.prototype.toString = function toString() {
  const source = Reflect.apply(sourceOf, this, [])
  return /\{\s*\[native code\]\s*\}$/.test(source) ? 'function () { [native code] }' : source
}
Error.prototype.toString = function toString() { return String(this.name) }

for (const key of Object.keys(globalThis)) Reflect.defineProperty(globalThis, key, { enumerable: false })

let context

function inside(changes, make) {
  const saved = context
  context = { ...saved, ...changes }
  try { return make() } finally { context = saved }
}

const name = () => pick(NAMES)
const key = () => pick(KEYS)
const property = (depth) => {
  const roll = below(10)
  if (roll < 5) return pick(['x', 'y', 'z', 'name', 'length'])
  if (roll < 7) return pick(["'x'", '0', '1', '1.5', "'a b'"])
  return '[' + expression(depth - 1) + ']'
}

function pattern(depth, leaf) {
  const target = () => depth > 0 && chance(25) ? pattern(depth - 1, leaf) : leaf()
  const initial = () => chance(35) ? ' = ' + expression(depth - 1) : ''
  if (chance(50)) {
    const items = many(0, 3, () => chance(15) ? '' : target() + initial())
    const rest = chance(20) ? [...items, '...' + target()] : items
    return '[' + rest.join(', ') + (rest.length > 0 && rest.at(-1) === '' ? ',' : '') + ']'
  }
  const items = many(0, 3, () => property(depth) + ': ' + target() + initial())
  return '{ ' + (chance(20) ? [...items, '...' + leaf()] : items).join(', ') + ' }'
}

function parameters(depth) {
  const names = [...NAMES].sort(() => 0).slice(below(4), 4 + below(3))
  let next = 0
  const leaf = () => names[next++] ?? 'p' + next
  const items = many(0, 3, () => (depth > 0 && chance(25) ? pattern(1, leaf) : leaf()) + (chance(20) ? ' = ' + expression(depth - 1) : ''))
  const simple = items.every((item) => /^\w+$/.test(item))
  const all = chance(15) ? [...items, '...' + leaf()] : items
  return { text: '(' + all.join(', ') + ')', simple: simple && all.length === items.length }
}

function code(depth, changes, simple) {
  return inside({ loop: false, breakable: false, labels: [], returns: true, ...changes }, () => {
    const strict = simple && !context.strict && chance(8)
    return '{ fuel(); ' + (strict ? "'use strict'; " : '') + inside({ strict: context.strict || strict }, () => many(1, 3, () => statement(depth - 1)).join(' ')) + (chance(60) ? ' return ' + expression(depth - 1) + ';' : '') + ' }'
  })
}

const PLAIN = { generator: false, async: false, method: false, derived: false, target: true, field: false }

function functional(depth, kind, label = '') {
  const generator = kind.includes('*')
  const asynchronous = kind.includes('async')
  const changes = { ...PLAIN, generator, async: asynchronous }
  const list = inside({ ...changes, inert: true }, () => parameters(depth))
  return (asynchronous ? 'async ' : '') + 'function' + (generator ? '* ' : ' ') + label + list.text + ' ' + code(depth, changes, list.simple)
}

function arrow(depth) {
  const asynchronous = chance(25)
  const changes = { generator: false, async: asynchronous }
  const list = inside({ ...changes, inert: true }, () => parameters(depth))
  const body = chance(50) ? inside(changes, () => '(' + expression(depth - 1) + ')') : code(depth, changes, list.simple)
  return '(' + (asynchronous ? 'async ' : '') + list.text + ' => ' + body + ')'
}

function method(depth, label, extra = {}) {
  const roll = below(10)
  const changes = { ...PLAIN, method: true, ...extra }
  if (roll < 2) return 'get ' + label + '() ' + code(depth, changes, true)
  if (roll < 4) return 'set ' + label + '(v) ' + code(depth, changes, true)
  const generator = roll === 4 || roll === 6
  const asynchronous = roll === 5 || roll === 6
  const list = inside({ ...changes, generator, async: asynchronous, inert: true }, () => parameters(depth))
  return (asynchronous ? 'async ' : '') + (generator ? '*' : '') + label + list.text + ' ' + code(depth, { ...changes, generator, async: asynchronous }, list.simple)
}

function classy(depth, label = '') {
  const derived = chance(45)
  const parent = derived ? ' extends ' + (chance(70) ? pick(['Base', 'Array', 'Object', 'null']) : unary(depth - 1)) : ''
  return inside({ strict: true, privates: ['#p', '#q'] }, () => {
    const members = many(0, 4, () => {
      const prefix = chance(30) ? 'static ' : ''
      const label = chance(80) ? pick(['x', 'y', 'm', "'n'", '1']) : '[' + inside({ inert: true }, () => expression(depth - 1)) + ']'
      const field = { ...PLAIN, method: true, field: true, inert: false }
      if (chance(35)) return prefix + label + (chance(75) ? ' = ' + inside(field, () => expression(depth - 1)) : '') + ';'
      if (chance(10)) return 'static { ' + inside({ ...field, loop: false, breakable: false, labels: [], returns: false }, () => statement(depth - 1)) + ' }'
      return prefix + method(depth, label)
    })
    const built = chance(35) ? ['constructor(...r) { ' + (derived && chance(90) ? (chance(20) ? 't(1); ' : '') + 'super(...r); ' : '') + inside({ ...PLAIN, method: true, loop: false, breakable: false, labels: [], returns: true }, () => statement(depth - 1)) + ' }'] : []
    const hidden = ['#p = ' + pick(LITERALS) + ';', chance(50) ? '#q() { return this.#p; }' : 'get #q() { return t(this.#p); }']
    return 'class ' + label + parent + ' { ' + [...hidden, ...built, ...members].join(' ') + ' }'
  })
}

function object(depth) {
  const items = many(0, 4, () => {
    const roll = below(12)
    if (roll < 6) return property(depth) + ': ' + expression(depth - 1)
    if (roll < 7) return name()
    if (roll < 8) return '...' + unary(depth - 1)
    return method(depth, property(depth))
  })
  return '({ ' + (chance(8) ? ['__proto__: ' + expression(depth - 1), ...items] : items).join(', ') + ' })'
}

const list = (depth) => many(0, 3, () => (chance(15) ? '...' : '') + expression(depth - 1)).join(', ')

function member(depth) {
  const base = chance(70) ? name() : unary(depth - 1)
  return base + (chance(60) ? '.' + pick(['x', 'y', 'z', 'length', 'name', 'm']) : '[' + expression(depth - 1) + ']')
}

function unary(depth) {
  if (depth <= 0) return chance(55) ? name() : '(' + pick(LITERALS) + ')'
  switch (below(27)) {
    case 0: case 1: return name()
    case 2: return '(' + pick(LITERALS) + ')'
    case 3: case 4: case 5: return 't(' + expression(depth - 1) + ')'
    case 6: return '[' + many(0, 4, () => chance(10) ? '' : (chance(15) ? '...' : '') + expression(depth - 1)).join(', ') + ']'
    case 7: case 8: return object(depth)
    case 9: return '(' + functional(depth, pick(['', '', '*', 'async', 'async*']), pick(['', '', 'k'])) + ')'
    case 10: return arrow(depth)
    case 11: return '(' + classy(depth, pick(['', '', 'K'])) + ')'
    case 12: return member(depth)
    case 13: return unary(depth - 1) + '?.' + pick(['x', 'y', 'm', '[' + expression(depth - 1) + ']', '(' + list(depth) + ')']) + (chance(30) ? '.x' : '')
    case 14: case 15: return unary(depth - 1) + '(' + list(depth) + ')'
    case 16: return member(depth) + '(' + list(depth) + ')'
    case 17: return '(' + functional(depth, '') + ')(' + list(depth) + ')'
    case 18: return '(new (' + unary(depth - 1) + ')(' + list(depth) + '))'
    case 19: return '\x60a${' + expression(depth - 1) + '}b${' + expression(depth - 1) + '}\x60'
    case 20: return 'tag\x60a${' + expression(depth - 1) + '}\\n\x60'
    case 21: return 'it(' + below(4) + ', ' + below(4) + ')'
    case 22: return 'spy(' + unary(depth - 1) + ')'
    case 23: return 'prim(' + pick(LITERALS) + ', ' + pick(LITERALS) + ')'
    case 24: return context.method ? pick(['super.x', 'super.m?.()', 'super[' + expression(depth - 1) + ']', 'this']) : 'this'
    case 25: return context.privates && context.method ? pick(['this.#p', 'this.#q', '(#p in ' + unary(depth - 1) + ')', '(' + unary(depth - 1) + ').#p', '(this.#p = ' + expression(depth - 1) + ')']) : name()
    default: return context.target ? pick(context.field ? ['new.target', 'this'] : ['new.target', 'arguments', 'arguments[0]', 'arguments.length']) : name()
  }
}

function expression(depth) {
  if (depth <= 0) return unary(depth)
  switch (below(20)) {
    case 0: case 1: case 2: {
      const operator = pick(BINARY)
      return '(' + (operator === '**' ? '(' + expression(depth - 1) + ')' : expression(depth - 1)) + ' ' + operator + ' ' + expression(depth - 1) + ')'
    }
    case 3: return '(' + expression(depth - 1) + ' ?? ' + expression(depth - 1) + ')'
    case 4: return '(' + expression(depth - 1) + ' ? ' + expression(depth - 1) + ' : ' + expression(depth - 1) + ')'
    case 5: return '(' + pick(['typeof ', 'void ', '!', '- ', '+ ', '~']) + unary(depth - 1) + ')'
    case 6: return '(delete ' + (context.strict || chance(80) ? member(depth) : name()) + ')'
    case 7: case 8: return '(' + (chance(65) ? name() : member(depth)) + ' ' + pick(ASSIGN) + ' ' + expression(depth - 1) + ')'
    case 9: return '(' + pick(['++', '--']) + (chance(60) ? name() : member(depth)) + ')'
    case 10: return '(' + (chance(60) ? name() : member(depth)) + pick(['++', '--']) + ')'
    case 11: return '(' + pattern(depth, () => chance(75) ? name() : member(1)) + ' = ' + expression(depth - 1) + ')'
    case 12: return '(' + unary(depth - 1) + pick([' in ', ' instanceof ']) + unary(depth - 1) + ')'
    case 13: case 14: {
      if (context.inert) return unary(depth)
      if (context.generator) return '(' + pick(['yield ', 'yield ', 'yield* ']) + expression(depth - 1) + ')'
      if (context.async) return '(await ' + unary(depth - 1) + ')'
      return unary(depth)
    }
    case 15: return context.async && !context.inert ? '(await ' + unary(depth - 1) + ')' : unary(depth)
    default: return unary(depth)
  }
}

function declaration(depth) {
  const kind = pick(['let', 'const', 'var', 'var'])
  const leaf = () => kind === 'var' ? name() : unique()
  if (chance(30)) return kind + ' ' + pattern(depth, leaf) + ' = ' + expression(depth - 1) + ';'
  return kind + ' ' + leaf() + (kind === 'const' || chance(85) ? ' = ' + expression(depth - 1) : '') + ';'
}

function unique() {
  const free = NAMES.filter((name) => !context.taken.has(name))
  if (free.length === 0) return 'u' + context.fresh.count++
  const chosen = pick(free)
  context.taken.add(chosen)
  return chosen
}

const block = (depth, changes = {}) => inside({ taken: new Set(NAMES.filter(() => chance(40))), ...changes }, () => '{ ' + many(0, 3, () => statement(depth - 1)).join(' ') + ' }')

const looped = (depth, changes = {}) => {
  const body = block(depth, { loop: true, breakable: true, ...changes })
  return '{ fuel(); ' + body.slice(2)
}

function statement(depth) {
  if (depth <= 0) return 't(' + expression(0) + ');'
  switch (below(24)) {
    case 0: case 1: case 2: return declaration(depth)
    case 3: case 4: case 5: return expression(depth) + ';'
    case 6: return 'if (' + expression(depth - 1) + ') ' + block(depth) + (chance(50) ? ' else ' + block(depth) : '')
    case 7: {
      const i = name()
      return 'for (' + pick(['let ', 'var ']) + i + ' = 0; ' + i + ' < ' + (1 + below(4)) + '; ' + i + '++) ' + looped(depth, { taken: new Set(NAMES) })
    }
    case 8: case 9: {
      const kind = pick(['let ', 'const ', 'var ', ''])
      const leaf = kind === '' ? () => chance(75) ? name() : member(1) : kind === 'var ' ? name : unique
      const text = inside({ taken: new Set() }, () => chance(40) ? pattern(1, leaf) : leaf())
      const waits = context.async && !context.inert && chance(40)
      return 'for ' + (waits ? 'await ' : '') + '(' + kind + text + ' of ' + (chance(50) ? 'it(' + below(4) + ', ' + below(4) + ')' : expression(depth - 1)) + ') ' + looped(depth, { taken: new Set(NAMES) })
    }
    case 10: return 'for (' + pick(['let ', 'const ', 'var ']) + name() + ' in ' + expression(depth - 1) + ') ' + looped(depth, { taken: new Set(NAMES) })
    case 11: return 'while (' + expression(depth - 1) + ') ' + looped(depth)
    case 12: return 'do ' + looped(depth) + ' while (' + expression(depth - 1) + ');'
    case 13: return 'switch (' + expression(depth - 1) + ') { ' + inside({ breakable: true, taken: new Set(NAMES) }, () => many(0, 3, () => (chance(80) ? 'case ' + expression(depth - 1) + ': ' : 'case t(1): ') + many(0, 2, () => statement(depth - 1)).join(' ')).concat(chance(50) ? ['default: ' + statement(depth - 1)] : []).join(' ')) + ' }'
    case 14: case 15: case 16: {
      const caught = chance(75)
      const binding = pick(['', '(e) ', '(e) ', '(' + inside({ taken: new Set() }, () => pattern(1, unique)) + ') '])
      return 'try ' + block(depth) + (caught ? ' catch ' + binding + block(depth, { taken: new Set(NAMES) }) : '') + (!caught || chance(50) ? ' finally ' + block(depth) : '')
    }
    case 17: {
      const label = 'l' + context.labels.length
      const chosen = { labels: [...context.labels, label] }
      if (chance(50)) return label + ': ' + block(depth, chosen)
      return label + ': for (var ' + name() + ' of ' + expression(depth - 1) + ') ' + looped(depth, { ...chosen, taken: new Set(NAMES) })
    }
    case 18: {
      const choices = [...(context.loop ? ['break;', 'continue;'] : context.breakable ? ['break;'] : []), ...context.labels.map((label) => 'break ' + label + ';'), ...(context.returns ? ['return ' + expression(depth - 1) + ';'] : []), 'throw ' + expression(depth - 1) + ';']
      return 'if (' + expression(1) + ') ' + pick(choices)
    }
    case 19: return functional(depth, pick(['', '', '*', 'async']), context.strict ? unique() : 'h' + below(3))
    case 20: return classy(depth, unique())
    case 21: return context.strict ? block(depth) : 'with (' + expression(depth - 1) + ') ' + block(depth)
    case 22: return 'eval(' + JSON.stringify(inside({ ...PLAIN, target: false, method: false, privates: undefined, loop: false, breakable: false, labels: [], returns: false }, () => statement(depth - 1))) + ');'
    default: return 't(' + expression(depth - 1) + ');'
  }
}

const start = () => pick(['[1, 2, 3]', '{ x: 1, y: [2] }', 'it(3, 1)', 'spy([1, 2])', 'spy({ x: 1 })', 'prim(1, "x")', 'new Base(1)', 'function () { return t(this === undefined); }', 'function* () { t(yield 1); yield* [2, 3]; }', '(x, y = t(x)) => y', 'class extends Base { x = 1; static y = 2; }', 'new Map([[1, 2]])', pick(LITERALS), pick(LITERALS)])

function guarded(depth) {
  const text = statement(depth)
  return chance(30) || /^(let|const|class|function|async) /.test(text) ? text : 'try { ' + text + ' } catch (e) { t(e); }'
}

let trace = []
let left = 0

function fuel() {
  if (--left < 0) throw new RangeError('fuel')
}

const known = new Map()

function show(value, depth = 2) {
  if (typeof value === 'string') return JSON.stringify(value.slice(0, 60))
  if (typeof value === 'bigint') return value + 'n'
  if (Object.is(value, -0)) return '-0'
  if (typeof value === 'symbol') return String(value)
  if (typeof value !== 'object' && typeof value !== 'function' || value === null) return String(value)
  if (known.has(value)) return known.get(value)
  try {
    if (value instanceof Error) return Object.getPrototypeOf(value).constructor.name
    if (value instanceof Promise) return 'Promise'
    if (value instanceof RegExp) return 'RegExp'
    const kind = typeof value === 'function' ? 'function' : Array.isArray(value) ? 'array' : 'object'
    if (depth === 0) return kind
    const own = Reflect.ownKeys(value)
    const keys = (typeof value === 'function' ? ['length', 'name', ...own.filter((key) => !['arguments', 'caller', 'length', 'name', 'prototype'].includes(key))].filter((key) => own.includes(key)) : own).slice(0, 8)
    const parts = keys.map((key) => {
      const found = Reflect.getOwnPropertyDescriptor(value, key)
      if (!found) return String(key) + '?'
      const flags = (found.writable ? 'w' : '') + (found.enumerable ? 'e' : '') + (found.configurable ? 'c' : '')
      return String(key) + ':' + (flags === 'wec' ? '' : flags + ':') + ('value' in found ? show(found.value, depth - 1) : 'accessor')
    })
    return kind + '{' + parts.join(' ') + '}'
  } catch (error) {
    return 'unshowable'
  }
}

function note(text) {
  if (trace.length < 60) trace.push(text)
}

function t(value) {
  fuel()
  note(show(value))
  return value
}

function it(count, mode) {
  let at = 0
  const step = (value, done) => mode === 1 ? { get done() { note('done'); return done }, get value() { note('value'); return value } } : { value, done }
  return {
    [Symbol.iterator]() { note('iterator'); return this },
    next(value) { fuel(); note('next' + (value === undefined ? '' : show(value))); return at < count ? step(at++, false) : step(undefined, true) },
    ...(mode === 3 ? {} : { return(value) { note('return' + show(value)); if (mode === 2) throw new TypeError('return'); return { value, done: true } } }),
    ...(mode === 0 ? { throw(value) { note('throw'); return { value: 't', done: true } } } : {}),
  }
}

function spy(target) {
  if (typeof target !== 'object' && typeof target !== 'function' || target === null || target === globalThis) return target
  return new Proxy(target, new Proxy({}, { get(_, trap) { fuel(); note(trap); return undefined } }))
}

const prim = (a, b) => ({ valueOf() { fuel(); note('valueOf'); return a }, toString() { fuel(); note('toString'); return b } })

const tag = (strings, ...values) => { note('tag' + show(strings) + show(strings.raw)); return values[0] }

class Base { constructor(...r) { note('Base' + r.length); this.x = r[0] } m() { fuel(); return this.x } get y() { note('y'); return 7 } }

for (const [name, value] of Object.entries({ Object, Array, Function, Base, ObjectPrototype: Object.prototype, ArrayPrototype: Array.prototype, FunctionPrototype: Function.prototype, BasePrototype: Base.prototype, global: globalThis })) known.set(value, name)

const HELPERS = { t, it, spy, prim, tag, fuel, Base }

async function run(source) {
  trace = []
  left = 300
  try {
    const result = new Function(...Object.keys(HELPERS), source)(...Object.values(HELPERS))
    note('=> ' + show(result))
    if (result instanceof Promise) result.then((value) => note('then ' + show(value)), (error) => note('catch ' + show(error)))
  } catch (error) {
    note('! ' + show(error))
  }
  for (let i = 0; i < 40; i++) await undefined
  left = 0
  return trace.join(' ; ')
}

function mutate(source) {
  const tokens = source.match(/\s+|[\w$#]+|'[^']*'|"(?:[^"\\]|\\.)*"|=>|\.\.\.|\?\.|\?\?=?|[-+*&|<>=!]+|./gs)
  const solid = tokens.flatMap((token, i) => /\S/.test(token) ? [i] : [])
  const EXTRA = ['await', 'yield', 'let', 'static', 'async', 'of', 'get', 'super', 'super()', 'new.target', 'arguments', 'eval', '#p', '#z', '=', '=>', '...', ',', ';', '\n', '(', ')', '{', '}', '[', ']', '?.', 'in', '**', '-', '01', '0_1', '1n', '\\u0061', "'\\07'", 'const', 'var', 'class', 'function', 'function*', 'async function', 'enum', 'implements', 'import.meta', 'import(0)', 'break', 'continue', 'return', 'default:', 'x:', '"use strict";', '/x/u', '\x60', '<!--', '@', 'using']
  for (const _ of many(1, 2, () => 0)) {
    const at = pick(solid)
    const roll = below(5)
    if (roll === 0) tokens[at] = ''
    else if (roll === 1) tokens[at] = pick(EXTRA)
    else if (roll === 2) tokens[at] += ' ' + pick(EXTRA)
    else if (roll === 3) tokens[at] = tokens[pick(solid)]
    else [tokens[at], tokens[solid[0]]] = [tokens[solid[0]], tokens[at]]
  }
  return tokens.join('')
}

function parse(source) {
  try {
    new Function(source)
    return 'accepted'
  } catch (error) {
    return error.name
  }
}

for (let round = 0; round < 400; round++) {
  const strict = chance(40)
  context = { ...PLAIN, strict, loop: false, breakable: false, labels: [], returns: true, taken: new Set(NAMES), fresh: { count: 0 }, privates: undefined, inert: false }
  const depth = 2 + below(3)
  const source = (strict ? "'use strict'; " : '') + 'var a = ' + start() + ', b = ' + start() + ', c = ' + pick(LITERALS) + ', d = ' + start() + ', e = ' + start() + ', f, g; ' + inside({ taken: new Set(NAMES) }, () => many(1, 5, () => guarded(depth)).join(' ')) + (chance(50) ? ' return [a, b, c, d];' : '')
  if (source.length > 3000) continue
  if (chance(40)) {
    const changed = mutate(source)
    console.log(round + ' call syntax ' + JSON.stringify(changed) + ' => ' + parse(changed))
  } else {
    console.log(round + ' call ' + (strict ? 'strict ' : 'sloppy ') + JSON.stringify(source) + ' => ' + await run(source))
  }
}
})()
