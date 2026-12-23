'use strict';

let state = (typeof SEED === 'number' ? SEED : +(typeof process === 'object' ? process.argv[2] : arguments[0])) | 0;

const print = console.log;
delete Error.stackTraceLimit;
Object.defineProperty(globalThis, Symbol.toStringTag, { value: 'global', configurable: true });
const word = () => {
  state = Math.imul(state ^ state >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0;
  let mixed = state;
  mixed = Math.imul(mixed ^ mixed >>> 12, 0x297a2d39);
  return (mixed ^ mixed >>> 15) >>> 0;
};
const below = (limit) => word() % limit;
const pick = (choices) => choices[below(choices.length)];

const { ownKeys, getOwnPropertyDescriptor, getPrototypeOf, apply, construct } = Reflect;
const same = Object.is, tag = Function.prototype.call.bind(Object.prototype.toString), quote = JSON.stringify, text = String, isArray = Array.isArray;

const roots = ['Object', 'Function', 'Array', 'String', 'Number', 'Boolean', 'Symbol', 'BigInt', 'Math', 'JSON', 'Reflect', 'Map', 'Set', 'WeakMap', 'WeakSet', 'RegExp', 'Date', 'Error', 'AggregateError', 'RangeError', 'Promise', 'Proxy', 'ArrayBuffer', 'DataView', 'Uint8Array', 'Int16Array', 'Float32Array', 'Float64Array', 'BigInt64Array', 'Uint8ClampedArray', 'Iterator', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'escape', 'unescape'];
const skipped = new Set(['Math.random', 'Date.now', 'Date', 'Date.parse', 'Function', 'Function.prototype.toString', 'Object.prototype.toLocaleString']);
const vague = /^Error\.prototype\.toString|^RegExp\.(last|left|right|input|\$)|^Math\.(a?(cos|sin|tan)h?|atan2|cbrt|exp|expm1|hypot|log|log10|log1p|log2|pow)$|Locale|^Date\.prototype\.(get|set)(?!UTC|Time|Iso)|^Date\.prototype\.to(String|DateString|TimeString)|stack|caller|arguments|captureStackTrace|prepareStackTrace/;
const functions = [];
const seen = new Set(), names = new Map();
const visit = (value, path, depth) => {
  if ((typeof value !== 'object' || value === null) && typeof value !== 'function' || seen.has(value)) return;
  seen.add(value);
  names.set(value, path);
  if (typeof value === 'function' && !skipped.has(path) && !vague.test(path)) functions.push([path, value]);
  if (depth > 3) return;
  for (const key of ownKeys(value)) {
    const field = getOwnPropertyDescriptor(value, key), name = path + (typeof key === 'symbol' ? '[' + key.description + ']' : '.' + key);
    if ('value' in field) { if (key !== 'constructor' && key !== 'caller' && key !== 'arguments') visit(field.value, name, depth + 1); } else { visit(field.get, name + ' get', depth + 1); visit(field.set, name + ' set', depth + 1); }
  }
};
for (const name of roots) if (name in globalThis) visit(globalThis[name], name, 0);
visit(getPrototypeOf(Uint8Array), 'TypedArray', 0);
visit(getPrototypeOf(function* () {}), 'GeneratorFunction.prototype', 0);
visit(getPrototypeOf([][Symbol.iterator]()), 'ArrayIteratorPrototype', 0);
visit(getPrototypeOf(new Map()[Symbol.iterator]()), 'MapIteratorPrototype', 0);
visit(getPrototypeOf(''[Symbol.iterator]()), 'StringIteratorPrototype', 0);
visit(getPrototypeOf(/a/[Symbol.matchAll]('')), 'RegExpStringIteratorPrototype', 0);
functions.sort((left, right) => left[0] < right[0] ? -1 : 1);
if (typeof PATHS === 'string') { const known = new Set(PATHS.split('\n')); functions.splice(0, functions.length, ...functions.filter(([path]) => known.has(path))); }
if (state === 0) { for (const [path] of functions) print(path); }

const { toString: sourceOf } = Function.prototype;
Function.prototype.toString = function toString() { const source = apply(sourceOf, this, []); return /\{\s*\[native code\]\s*\}$/.test(source) ? 'function () { [native code] }' : source; };

let trace = [], depth = 0;
const show = (value, level = 0) => {
  if (typeof value === 'number') return same(value, -0) ? '-0' : text(value);
  if (typeof value === 'string') return quote(value.length > 60 ? value.slice(0, 60) + value.length : value);
  if (typeof value === 'bigint') return value + 'n';
  if (typeof value === 'symbol') return text(value);
  if (typeof value !== 'object' && typeof value !== 'function' || value === null) return text(value);
  try {
    if (level > 2) return '...';
    if (value === globalThis) return 'global';
    if (seen.has(value)) return typeof value + ' ' + names.get(value);
    const own = ownKeys(value), keys = typeof value === 'function' ? own.filter((key) => key !== 'prototype').concat(own.filter((key) => key === 'prototype')) : own;
    let result = (typeof value === 'function' ? 'function' : tag(value)) + (Object.isExtensible(value) ? '' : '!') + '{';
    let count = 0;
    for (const key of keys) {
      if (key === 'stack' || key === 'line' || key === 'originalLine' || key === 'originalColumn' || key === 'column' || key === 'sourceURL' || key === 'fileName' || key === 'lineNumber' || key === 'columnNumber' || key === 'message' || key === 'arguments' || key === 'caller') continue;
      if (count++ > 12) { result += keys.length; break; }
      const field = getOwnPropertyDescriptor(value, key);
      if (!field) { result += text(key) + ':gone,'; continue; }
      result += text(key) + ':' + ('value' in field ? show(field.value, level + 1) : 'accessor') + (field.writable === false ? 'r' : '') + (field.enumerable ? '' : 'h') + (field.configurable ? '' : 'f') + ',';
    }
    return result + '}';
  } catch (error) { return 'unshowable ' + kind(error); }
};
const kind = (error) => { try { return typeof error === 'object' && error !== null && typeof error.name === 'string' ? error.name : show(error); } catch { return 'odd error'; } };
const note = (name, result) => { if (trace.length < 12) trace.push(name); return result; };

const functionMakers = [
  () => (...values) => note('f' + values.length, values[0]),
  () => (a, b) => note('compare', a < b ? -1 : 1),
  () => () => note('true', true),
  () => () => note('zero', 0),
  () => () => { note('throw'); throw new RangeError('foo'); },
  () => function () { return note('this', this); },
  () => class Foo {},
  () => pick(functions)[1],
];
const objectMakers = [
  () => ({}),
  () => ({ length: pick([0, 1, 2, 3, -1, 2.5, '2', NaN]), 0: 'a', 1: 5, 2: 'c' }),
  () => Object.freeze([1, 2, 3]),
  () => [3, 1, 2],
  () => [1, , 'b', undefined, null, -0, NaN],
  () => ['a', 'B', 'c', 'a'],
  () => [],
  () => [[1, 2], ['x', [3, [4]]]],
  () => new Map([[1, 'a'], ['b', 2], [NaN, 3]]),
  () => new Set([1, 'b', NaN]),
  () => new WeakMap(),
  () => /a(b)?|c/,
  () => /(?<first>.)(?<rest>.*)/g,
  () => /[a-c]/giy,
  () => new Date(pick([0, 1e12, -1, NaN, 8.64e15, 951782400000])),
  () => new Uint8Array([1, 2, 255, 0]),
  () => new Int16Array(3),
  () => new Float64Array([1.5, NaN, -0, Infinity]),
  () => new BigInt64Array([1n, -1n]),
  () => new ArrayBuffer(8),
  () => new ArrayBuffer(4, { maxByteLength: 8 }),
  () => new DataView(new ArrayBuffer(8), 1),
  () => Object('foo'),
  () => Object(5),
  () => Object(true),
  () => Object(5n),
  () => Object(Symbol.iterator),
  () => { const error = new RangeError('foo', { cause: 1 }); delete error.stack; return error; },
  () => (function* () { yield 1; yield 'b'; return 3; })(),
  () => [1, 2, 3].values(),
  () => new Map([[1, 2]]).entries(),
  () => ({ valueOf() { return note('valueOf', 7); }, toString() { return note('toString', 'bar'); } }),
  () => ({ [Symbol.toPrimitive](hint) { return note('primitive ' + hint, pick([1, 'x', 2n])); } }),
  () => ({ get length() { return note('length', 2); }, get 0() { return note('zero', 1); }, get 1() { return note('one', 2); } }),
  () => ({ [Symbol.iterator]() { note('iterate'); let left = 3; return { next() { return note('next', { done: left-- === 0, value: left }); }, return() { return note('return', {}); } }; } }),
  () => ({ then: 1, value: 5, writable: true, get: undefined }),
  () => ({ value: pick([1, 'a']), enumerable: true, configurable: pick([true, false]) }),
  () => ({ get() { return note('get', 4); }, set() { note('set'); } }),
  () => Object.create(null),
  () => Object.create([1, 2]),
  () => Object.assign(Object.create({ inherited: 1 }), { b: 1, 2: 2, a: 3, 1: 4 }),
  () => new Proxy(pick([[1, 2, 3], {}, function () {}]), new Proxy({}, { get(target, name) { note('trap ' + text(name)); } })),
  () => { const pair = Proxy.revocable({}, {}); pair.revoke(); return pair.proxy; },
  () => Object.defineProperty([1, 2, 3], 'length', { writable: false }),
  () => Object.defineProperty([1, 2, 3], 1, { get() { return note('element', 9); }, configurable: false }),
  () => class Foo extends Array {}.from([1, 2, 3]),
  () => { const list = [1, 2, 3, 4]; list.constructor = { [Symbol.species]: pick([undefined, null, Array, function (count) { note('species ' + count); return { length: count }; }]) }; return list; },
  () => { const buffer = new ArrayBuffer(8, { maxByteLength: 16 }); const list = new Uint8Array(buffer, 2); buffer.resize(pick([1, 4, 12])); return list; },
  () => { const buffer = new ArrayBuffer(8), list = new Uint8Array(buffer); buffer.transfer(); return pick([buffer, list]); },
];
const primitives = [undefined, null, true, false, 0, -0, 1, 2, 3, -1, 5, 7.5, 0.1, 16, 36, 100, 255, 2 ** 31, 2 ** 32, 2 ** 32 - 1, 2 ** 53, -(2 ** 53), 1e21, 1e-7, NaN, Infinity, -Infinity, 0n, 1n, -1n, 2n ** 64n, '', 'a', 'abcabc', 'foo bar', '0', '1', '-1', '1.5', '0x1f', ' 12 ', '1e3', 'length', '\u00e9e\u0301', '\ud83d\ude00', '\ud83d', '\u0130\u00df', '%41', '%', 'NFD', 'g', 'gimsuy', '$1$&', '[1,{"a":2}]', '2020-01-01', 'string', Symbol.iterator, Symbol('foo'), Symbol.for('bar')];
const anyValue = () => { const roll = below(100); return roll < 50 ? pick(primitives) : roll < 88 ? pick(objectMakers)() : pick(functionMakers)(); };
const suited = (path) => {
  const owner = path.split('.')[0], name = owner.replace('Prototype', '');
  const wanted = { Array: [3, 4, 5, 6, 7, 45, 46], String: [22], Number: [23], Map: [8], Set: [9], RegExp: [11, 12, 13], Date: [14], TypedArray: [15, 16, 17, 18, 47], ArrayBuffer: [19, 20], DataView: [21], ArrayIterator: [29], MapIterator: [30], Iterator: [28, 29, 34], GeneratorFunction: [28], BigInt: [25], Boolean: [24], Symbol: [26], Error: [27] }[name];
  if (!wanted || below(5) === 0) return anyValue();
  if (name === 'String' && below(3)) return pick(primitives.filter((value) => typeof value === 'string'));
  if (name === 'Number' && below(3)) return pick(primitives.filter((value) => typeof value === 'number'));
  return objectMakers[pick(wanted)]();
};
const { valueOf: timeOf } = Date.prototype, { then: settle } = Promise.prototype;
const isDate = (value) => { try { apply(timeOf, value, []); return true; } catch { return false; } };
const hosted = new Set(['stack', 'line', 'column', 'sourceURL', 'originalLine', 'originalColumn', 'fileName', 'lineNumber', 'columnNumber']);
const listing = /^(Reflect\.ownKeys|Object\.getOwnProperty(Names|Symbols|Descriptors))$/;
const lengthy = (path, receiver, values) => {
  if (/repeat|pad(Start|End)/.test(path)) return values.some((value) => typeof value === 'number' && value > 1e5);
  const wide = [receiver, ...values].some((value) => { try { return typeof value === 'object' && value !== null && value.length > 1e6; } catch { return false; } });
  return wide || /^(ArrayBuffer|(TypedArray|\w+Array)(\.|$)|Array$|Array\.from|Array\.prototype\.(with|splice|toSpliced|fill))|resize|transfer|BigInt\.as/.test(path) && values.some((value) => isDate(value) || typeof value === 'number' && value > 1e5 || typeof value === 'bigint' && value > 100000n);
};

for (let round = 0; round < (state === 0 ? 0 : 700); round++) {
  const [path, target] = pick(functions), values = Array.from({ length: below(4) }, anyValue), receiver = suited(path), before = state;
  if (lengthy(path, receiver, values) || (listing.test(path) || path.startsWith('Proxy')) && seen.has(values[0])) continue;
  if (/sort/i.test(path) && values.length > 0) values[0] = pick([undefined, 5, (a, b) => text(a) < text(b) ? -1 : text(a) > text(b) ? 1 : 0]);
  const inputs = [receiver, ...values].map((value) => show(value));
  trace = [];
  let result, mode = 'call';
  try {
    if (path[0] >= 'A' && path[0] <= 'Z' && !path.includes('.') && below(4)) { mode = 'new'; result = construct(target, values); } else result = apply(target, receiver, values);
    if (tag(result) === '[object Promise]' && ownKeys(result).length === 0) apply(settle, result, [undefined, () => {}]);
    if (listing.test(path) && isArray(result)) result = result.filter((key) => !hosted.has(key));
    result = path.startsWith('Promise') ? tag(result) : show(result);
  } catch (error) { result = 'throws ' + kind(error); }
  const outputs = [receiver, ...values].map((value) => show(value)).map((shown, i) => shown === inputs[i] ? '' : i + '=' + shown).join(' ');
  state = before;
  word();
  print(round, mode, path, '(' + inputs.join('; ') + ')', '=>', result, outputs, trace.join(' '));
}
