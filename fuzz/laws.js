'use strict';

let state = (typeof SEED === 'number' ? SEED : +process.argv[2]) | 0;

const word = () => {
  state = Math.imul(state ^ state >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0;
  let mixed = state;
  mixed = Math.imul(mixed ^ mixed >>> 12, 0x297a2d39);
  return (mixed ^ mixed >>> 15) >>> 0;
};
const below = (limit) => word() % limit;
const pick = (choices) => choices[below(choices.length)];
const view = new DataView(new ArrayBuffer(8));
const fromBits = (high, low) => { view.setUint32(0, high); view.setUint32(4, low); return view.getFloat64(0); };
const bitsOf = (number) => { view.setFloat64(0, number); return view.getBigInt64(0); };
const fromBig = (bits) => { view.setBigInt64(0, bits); return view.getFloat64(0); };
const finite = (make) => { for (;;) { const number = make(); if (Number.isFinite(number)) return number; } };

const anyNumber = () => pick([
  () => fromBits(word(), word()),
  () => below(1000) - 500,
  () => (below(200000) - 100000) / 100,
  () => pick([0, -0, 1, -1, 2 ** 31, -(2 ** 31), 2 ** 32, 2 ** 53, 2 ** 53 - 1, 2 ** 63, 5e-324, 1.7976931348623157e308, NaN, Infinity, -Infinity, 0.5, 1.5, 2.5, -0.5, 254.5, 65504, 65520]),
  () => (word() - 2 ** 31) * 2 ** (below(80) - 40),
])();
const finiteNumber = () => finite(anyNumber);
const anyBig = () => { let value = 0n; for (let i = below(6); i >= 0; i--) value = value << 32n | BigInt(word()); return (below(2) ? -value : value) >> BigInt(below(40)); };
const anyText = (limit = 12) => {
  let text = '';
  for (let i = below(limit); i > 0; i--) text += pick(['a', 'b', 'A', '0', ' ', '\n', '"', '\\', '%', '\u00e9', '\u00df', '\u0130', '\u03a3', '\u4e2d', '\ud83d\ude00', '\ud83d', '\udc00', '\u2028', 'e\u0301', '\0']);
  return text;
};
const anyList = (make, limit = 20) => Array.from({ length: below(limit) }, make);

const show = (value) => typeof value === 'number' ? (Object.is(value, -0) ? '-0' : String(value)) : typeof value === 'bigint' ? value + 'n' : value === undefined ? 'undefined' : JSON.stringify(value, (key, inner) => typeof inner === 'number' ? show(inner) : typeof inner === 'bigint' ? inner + 'n' : inner === undefined ? 'undefined' : inner);
const equal = (law, actual, expected, ...inputs) => { if (show(actual) !== show(expected)) console.log(law, 'gave', show(actual), 'not', show(expected), 'for', ...inputs.map(show)); };

const fraction = (number) => {
  const bits = BigInt.asUintN(63, bitsOf(number)), exponent = Number(bits >> 52n), low = bits & (1n << 52n) - 1n;
  const mantissa = exponent ? low | 1n << 52n : low, power = (exponent || 1) - 1075;
  return power < 0 ? [mantissa, 1n << BigInt(-power)] : [mantissa << BigInt(power), 1n];
};
const nearest = (top, bottom) => { const twice = top * 2n + bottom; return twice / (bottom * 2n); };
const closest = (top, bottom, candidate) => {
  if (candidate === Infinity) return top * 1n >= bottom * ((1n << 1024n) - (1n << 970n));
  const distance = (number) => { const [a, b] = fraction(number), gap = top * b - a * bottom; return [gap < 0n ? -gap : gap, b]; };
  const [gap, scale] = distance(candidate), bits = bitsOf(candidate);
  for (const other of [bits - 1n, bits + 1n]) {
    if (other < 0n || fromBig(other) === Infinity) continue;
    const [otherGap, otherScale] = distance(fromBig(other));
    if (otherGap * scale < gap * otherScale || otherGap * scale === gap * otherScale && bits & 1n) return false;
  }
  return true;
};

const laws = {
  'number text reads back'() {
    const number = anyNumber();
    equal('Number(String(x))', Number(String(number)), number === 0 ? 0 : number, number);
    if (Number.isFinite(number)) equal('parseFloat(toPrecision(17))', parseFloat(number.toPrecision(17)), number === 0 ? 0 : number, number);
  },
  'number text is shortest'() {
    const number = Math.abs(finiteNumber()), digits = String(number).replace(/e.*/, '').replace('.', '').replace(/^0+|0+$/g, '').length;
    if (digits > 1) equal('shorter text', Number(number.toPrecision(digits - 1)) === number, false, number);
  },
  'toFixed is exact'() {
    const number = finite(() => pick([() => (below(2000000) - 1000000) / pick([8, 100, 1000, 64, 3]), finiteNumber])()), places = below(25);
    if (Math.abs(number) >= 1e21) return;
    const [top, bottom] = fraction(number), digits = String(nearest(top * 10n ** BigInt(places), bottom)).padStart(places + 1, '0');
    const text = places ? digits.slice(0, -places) + '.' + digits.slice(-places) : digits;
    equal('toFixed', number.toFixed(places), (number < 0 ? '-' : '') + text, number, places);
  },
  'toExponential is exact'() {
    const number = Math.abs(finiteNumber()), places = below(25);
    if (number === 0) return;
    const [top, bottom] = fraction(number);
    let power = Math.floor(Math.log10(number)) + 2;
    while (power < 0 ? top * 10n ** BigInt(-power) < bottom : top < bottom * 10n ** BigInt(power)) power--;
    const shift = BigInt(places - power);
    let digits = String(shift >= 0n ? nearest(top * 10n ** shift, bottom) : nearest(top, bottom * 10n ** -shift));
    if (digits.length > places + 1) { digits = digits.slice(0, -1); power++; }
    equal('toExponential', number.toExponential(places), digits[0] + (places ? '.' + digits.slice(1) : '') + 'e' + (power < 0 ? '-' : '+') + Math.abs(power), number, places);
  },
  'decimal text reads as the closest number'() {
    const digits = String(anyBig()).replace('-', ''), power = below(700) - 370;
    const top = power < 0 ? BigInt(digits) : BigInt(digits) * 10n ** BigInt(power), bottom = power < 0 ? 10n ** BigInt(-power) : 1n;
    const number = Number(digits + 'e' + power);
    equal('Number(decimal)', closest(top, bottom, number), true, digits + 'e' + power, number);
  },
  'numbers in other bases'() {
    const radix = 2 + below(35), base = BigInt(radix), number = Math.abs(pick([finiteNumber, () => word() / 2 ** 32, () => finiteNumber() % 2 ** 53])()), text = number.toString(radix);
    if (number === 0 || radix === 10) return;
    const [whole, part = ''] = text.split('.'), read = (digits) => [...digits].reduce((value, digit) => value * base + BigInt(parseInt(digit, 36)), 0n);
    let digits = read(whole + part), unit = 1n, scale = base ** BigInt(part.length);
    const rounds = (value) => closest(value, scale, number) && !closest(value, scale, Infinity);
    while (digits % base === 0n) { digits /= base; unit *= base; }
    equal('toString(radix) reads back', rounds(digits * unit), true, number, radix);
    for (const shorter of [digits / base, digits / base + 1n]) equal('shorter toString(radix)', rounds(shorter * base * unit), false, number, radix);
    const [top, bottom] = fraction(number), gap = digits * unit * bottom - top * scale;
    equal('nearest toString(radix)', 2n * (gap < 0n ? -gap : gap) <= unit * bottom, true, number, radix);
    if (!part) equal('parseInt(toString(radix))', parseInt(text, radix), number, number, radix);
  },
  'integers in other bases'() {
    const radix = 2 + below(35), number = below(2 ** 31) * below(2 ** 21), big = anyBig();
    equal('parseInt(toString(radix))', parseInt(number.toString(radix), radix), number, number, radix);
    let value = 0n;
    for (const digit of big.toString(radix).replace('-', '')) value = value * BigInt(radix) + BigInt(parseInt(digit, 36));
    equal('BigInt toString(radix)', big < 0n ? -value : value, big, big, radix);
    equal('BigInt text', BigInt(String(big)), big, big);
  },
  'bigint arithmetic'() {
    const a = anyBig(), b = anyBig(), c = anyBig(), shift = BigInt(below(200));
    equal('distribute', (a + b) * c, a * c + b * c, a, b, c);
    equal('square', (a - b) * (a + b), a * a - b * b, a, b);
    if (b) {
      equal('divide', a / b * b + a % b, a, a, b);
      const size = (value) => value < 0n ? -value : value;
      equal('remainder size', size(a % b) < size(b) && (a % b === 0n || a % b < 0n === a < 0n), true, a, b);
    }
    equal('and or', (a & b) + (a | b), a + b, a, b);
    equal('xor', a ^ b, (a | b) - (a & b), a, b);
    equal('not', ~a, -a - 1n, a);
    equal('shift left', a << shift, a * 2n ** shift, a, shift);
    equal('shift right', a >> shift, (a - (a % 2n ** shift + 2n ** shift) % 2n ** shift) / 2n ** shift, a, shift);
    equal('asUintN', BigInt.asUintN(Number(shift), a), (a % 2n ** shift + 2n ** shift) % 2n ** shift, a, shift);
    if (shift) equal('asIntN', BigInt.asIntN(Number(shift), a), BigInt.asUintN(Number(shift), a + 2n ** (shift - 1n)) - 2n ** (shift - 1n), a, shift);
    equal('compare', a < b, (a - b).toString()[0] === '-', a, b);
    equal('Number(BigInt)', closest(a < 0n ? -a : a, 1n, Math.abs(Number(a))), true, a);
  },
  'bigints compare with numbers'() {
    const number = finiteNumber(), big = below(2) ? anyBig() : BigInt(Math.trunc(number)) + BigInt(below(3) - 1);
    const [top, bottom] = fraction(number), signed = number < 0 ? -top : top, gap = big * bottom - signed;
    equal('big < number', big < number, gap < 0n, big, number);
    equal('big > number', big > number, gap > 0n, big, number);
    equal('big == number', big == number, gap === 0n, big, number);
  },
  'numbers wrap into integers'() {
    const number = anyNumber(), whole = Number.isFinite(number) ? BigInt(Math.trunc(number)) : 0n;
    equal('| 0', number | 0, Number(BigInt.asIntN(32, whole)), number);
    equal('>>> 0', number >>> 0, Number(BigInt.asUintN(32, whole)), number);
    for (const [kind, bits, signed] of [[Int8Array, 8, 1], [Uint8Array, 8, 0], [Int16Array, 16, 1], [Uint16Array, 16, 0], [Int32Array, 32, 1], [Uint32Array, 32, 0]]) {
      equal(kind.name, new kind([number])[0], Number(signed ? BigInt.asIntN(bits, whole) : BigInt.asUintN(bits, whole)), number);
    }
    const low = Math.floor(number), rest = number - low;
    const clamped = !(number > 0) ? 0 : number >= 255 ? 255 : rest < 0.5 ? low : rest > 0.5 ? low + 1 : low + low % 2;
    equal('clamped', new Uint8ClampedArray([number])[0], clamped, number);
    equal('imul', Math.imul(number, 0x12345679), Number(BigInt.asIntN(32, whole * 0x12345679n)), number);
    equal('clz32', Math.clz32(number), 32 - (number >>> 0 ? (number >>> 0).toString(2).length : 0), number);
  },
  'narrow floats round to nearest even'() {
    const number = finiteNumber();
    for (const [name, round, width, least, most] of [['fround', Math.fround, 24, -149, 128], ['f16round', Math.f16round, 11, -24, 16]]) {
      if (typeof round !== 'function') continue;
      const [top, bottom] = fraction(number);
      const power = Math.max((top.toString(2).length - bottom.toString(2).length) - width - 1, least);
      let result = Infinity;
      for (let scale = power; scale < power + 4; scale++) {
        const [a, b] = scale < 0 ? [top << BigInt(-scale), bottom] : [top, bottom << BigInt(scale)];
        let whole = a / b;
        const rest = (a - whole * b) * 2n;
        if (rest > b || rest === b && whole & 1n) whole++;
        if (whole <= 1n << BigInt(width)) { result = Number(whole) * 2 ** scale; break; }
      }
      if (result >= 2 ** most) result = Infinity;
      equal(name, round(number), number < 0 || Object.is(number, -0) ? -result : result, number);
    }
  },
  'rounding'() {
    const number = finiteNumber(), [top, bottom] = fraction(number), signed = number < 0 ? -top : top;
    const down = signed >= 0n ? signed / bottom : -((-signed + bottom - 1n) / bottom);
    equal('floor', BigInt(Math.floor(number)), down, number);
    equal('ceil', BigInt(Math.ceil(number)), signed % bottom ? down + 1n : down, number);
    equal('trunc', BigInt(Math.trunc(number)), signed / bottom, number);
    const twice = signed * 2n + bottom, half = bottom * 2n;
    equal('round', BigInt(Math.round(number)), twice >= 0n ? twice / half : -((-twice + half - 1n) / half), number);
    equal('sign of zero', [Math.round(-0.2), Math.ceil(-0.5), Math.trunc(-0.9), Math.floor(-0)], [-0, -0, -0, -0]);
  },
  'arithmetic is correctly rounded'() {
    const a = Math.abs(finiteNumber()), b = Math.abs(finiteNumber()), [p, q] = fraction(a), [s, t] = fraction(b);
    equal('+', closest(p * t + s * q, q * t, a + b), true, a, b);
    equal('*', closest(p * s, q * t, a * b), true, a, b);
    if (b) {
      equal('/', closest(p * t, q * s, a / b), true, a, b);
      const left = p * t % (s * q), size = q * t;
      equal('%', closest(left, size, a % b), true, a, b);
    }
    const root = Math.sqrt(a), bits = bitsOf(root);
    if (a) {
      const [low, scale] = fraction(fromBig(bits - 1n)), [high, over] = fraction(fromBig(bits + 1n)), [m, n] = fraction(root);
      const under = m * scale + low * n, above = m * over + high * n;
      equal('sqrt', under * under * q <= 4n * p * n * n * scale * scale && above * above * q >= 4n * p * n * n * over * over, true, a);
    }
  },
  'sorting'() {
    const numbers = anyList(anyNumber, 60), texts = anyList(() => anyText(4), 40), pairs = anyList(() => [below(6), below(100)], 80);
    const insert = (list, before) => { const result = []; for (const item of list) { let at = result.length; while (at > 0 && before(item, result[at - 1])) at--; result.splice(at, 0, item); } return result; };
    equal('sort()', texts.slice().sort(), insert(texts, (a, b) => a < b), texts);
    equal('sort numbers as text', numbers.slice().sort(), insert(numbers, (a, b) => String(a) < String(b)), numbers);
    equal('stable sort', pairs.toSorted((a, b) => a[0] - b[0]), insert(pairs, (a, b) => a[0] < b[0]), pairs);
    const typed = new Float64Array(numbers), order = (a, b) => a !== a ? false : b !== b ? true : a < b || a === 0 && b === 0 && Object.is(a, -0) && !Object.is(b, -0);
    equal('typed sort', [...typed.sort()], insert(numbers, order), numbers);
  },
  'array methods match plain loops'() {
    const list = anyList(() => below(50), 12), a = below(30) - 15, b = below(30) - 15, c = below(30) - 15, length = list.length;
    const clamp = (value) => value < 0 ? Math.max(length + value, 0) : Math.min(value, length);
    const range = (from, to) => { const result = []; for (let i = from; i < to; i++) result[result.length] = list[i]; return result; };
    equal('slice', list.slice(a, b), range(clamp(a), clamp(b)), list, a, b);
    const at = clamp(a), count = Math.min(Math.max(b, 0), length - at), copy = list.slice();
    equal('splice result', copy.splice(a, b, 'foo', 'bar'), range(at, at + count), list, a, b);
    equal('splice', copy, [...range(0, at), 'foo', 'bar', ...range(at + count, length)], list, a, b);
    equal('toSpliced', list.toSpliced(a, b, 'foo', 'bar'), copy, list, a, b);
    const filled = list.slice();
    for (let i = clamp(b); i < clamp(c); i++) filled[i] = 'foo';
    equal('fill', list.slice().fill('foo', b, c), filled, list, b, c);
    const moved = list.slice(), from = clamp(b), size = Math.min(clamp(c) - from, length - at);
    for (let i = 0; i < size; i++) moved[at + i] = list[from + i];
    equal('copyWithin', list.slice().copyWithin(a, b, c), moved, list, a, b, c);
    equal('typed copyWithin', [...new Uint8Array(list).copyWithin(a, b, c)], moved, list, a, b, c);
    const needle = below(50);
    let first = -1, last = -1;
    for (let i = 0; i < length; i++) if (list[i] === needle) { if (first < 0) first = i; last = i; }
    equal('indexOf', [list.indexOf(needle), list.lastIndexOf(needle), list.includes(needle)], [first, last, first >= 0], list, needle);
    const nest = (depth) => anyList(() => depth && below(3) === 0 ? nest(depth - 1) : below(9), 5), nested = nest(3), depth = below(4);
    const flatten = (items, left) => { const result = []; for (const item of items) if (left && Array.isArray(item)) result.push(...flatten(item, left - 1)); else result.push(item); return result; };
    equal('flat', nested.flat(depth), flatten(nested, depth), nested, depth);
    equal('reverse', list.toReversed(), list.reduce((result, item) => [item, ...result], []), list);
  },
  'string methods match plain loops'() {
    const text = anyText(20), part = below(3) ? text.slice(below(20), below(20)) : anyText(3), a = below(30) - 8, b = below(30) - 8;
    let first = -1, last = -1;
    for (let i = 0; i + part.length <= text.length; i++) {
      let same = true;
      for (let k = 0; k < part.length; k++) if (text.charCodeAt(i + k) !== part.charCodeAt(k)) same = false;
      if (same) { if (first < 0) first = i; last = i; }
    }
    equal('indexOf', [text.indexOf(part), text.lastIndexOf(part), text.includes(part), text.startsWith(part), text.endsWith(part)], [first, last, first >= 0, text.slice(0, part.length) === part, part.length <= text.length && text.slice(text.length - part.length) === part], text, part);
    let units = '';
    for (let i = Math.max(Math.min(a, b), 0); i < Math.min(Math.max(a, b), text.length); i++) units += text[i];
    equal('substring', text.substring(a, b), units, text, a, b);
    equal('split join', text.split(part).join(part), text, text, part);
    if (part) equal('replaceAll', text.replaceAll(part, () => 'foo'), text.split(part).join('foo'), text, part);
    equal('units', String.fromCharCode(...Array.from({ length: text.length }, (_, i) => text.charCodeAt(i))), text, text);
    equal('scalars', String.fromCodePoint(...Array.from(text, (character) => character.codePointAt(0))), text, text);
    equal('isWellFormed', text.isWellFormed(), text.toWellFormed() === text, text);
    if (text.isWellFormed()) {
      equal('encodeURIComponent', decodeURIComponent(encodeURIComponent(text)), text, text);
      equal('compose', text.normalize('NFD').normalize('NFC'), text.normalize('NFC'), text);
    }
    equal('escape', unescape(escape(text)), text, text);
    equal('case', text.toUpperCase().toUpperCase(), text.toUpperCase(), text);
    equal('trim', text.trim(), text.replace(/^\s+|\s+$/g, ''), text);
    equal('order', text < part, (() => { for (let i = 0; ; i++) { if (i >= part.length) return false; if (i >= text.length) return true; if (text.charCodeAt(i) !== part.charCodeAt(i)) return text.charCodeAt(i) < part.charCodeAt(i); } })(), text, part);
  },
  'json round trips'() {
    const make = (depth) => pick([() => below(2) ? null : true, finiteNumber, () => anyText(), ...depth ? [() => anyList(() => make(depth - 1), 5), () => Object.fromEntries(anyList(() => [anyText(4), make(depth - 1)], 5))] : []])();
    const value = make(3), text = JSON.stringify(value), space = below(5);
    equal('JSON.parse', JSON.stringify(JSON.parse(text)), text, text);
    equal('JSON.stringify indented', JSON.stringify(JSON.parse(JSON.stringify(value, null, space))), text, text, space);
    equal('JSON text is well formed', text.isWellFormed(), true, text);
  },
  'maps and sets keep insertion order'() {
    const map = new Map(), set = new Set(), entries = [];
    for (let i = 0; i < 60; i++) {
      const key = pick([() => below(12), () => pick(['a', 'b', '1', NaN, -0, 0, 1n, 2n ** 70n]), () => anyText(3)])(), at = entries.findIndex(([other]) => other === key || other !== other && key !== key);
      if (below(3)) {
        map.set(key, i); set.add(key);
        if (at < 0) entries.push([key === 0 ? 0 : key, i]); else entries[at][1] = i;
      } else {
        equal('delete', [map.delete(key), set.delete(key)], [at >= 0, at >= 0], key);
        if (at >= 0) entries.splice(at, 1);
      }
    }
    equal('Map', [...map], entries);
    equal('Set', [...set], entries.map(([key]) => key));
  },
  'dates match a plain calendar'() {
    const days = below(6000000) - 3000000, time = days * 86400000 + below(86400000), date = new Date(time);
    let year = 1970 + Math.floor(days / 365.2425);
    const leap = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), start = (y) => 365 * (y - 1970) + Math.floor((y - 1969) / 4) - Math.floor((y - 1901) / 100) + Math.floor((y - 1601) / 400);
    while (start(year) > days) year--;
    while (start(year + 1) <= days) year++;
    let day = days - start(year), month = 0;
    for (const size of [31, leap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]) { if (day < size) break; day -= size; month++; }
    equal('date fields', [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCDay()], [year, month, day + 1, ((days + 4) % 7 + 7) % 7], time);
    equal('ISO text', Date.parse(date.toISOString()), time, time);
    equal('UTC text', Date.parse(date.toUTCString()), Math.floor(time / 1000) * 1000, time);
    if (year >= 100) equal('Date.UTC', Date.UTC(year, month, day + 1, 0, 0, 0, time - days * 86400000), time, time);
  },
  'views agree with typed arrays'() {
    const bytes = new Uint8Array(anyList(() => below(256), 40).concat([1, 2, 3, 4, 5, 6, 7, 8])), at = below(bytes.length - 7), window = new DataView(bytes.buffer);
    let value = 0n;
    for (let i = 0; i < 8; i++) value = value << 8n | BigInt(bytes[at + i]);
    equal('getBigUint64', window.getBigUint64(at), value, [...bytes], at);
    equal('getInt32', window.getInt32(at), Number(BigInt.asIntN(32, value >> 32n)), [...bytes], at);
    equal('getUint16', window.getUint16(at, true), bytes[at] | bytes[at + 1] << 8, [...bytes], at);
    const copy = bytes.slice(at, at + 8).reverse();
    equal('getFloat64', window.getFloat64(at, true), new DataView(copy.buffer).getFloat64(0), [...bytes], at);
    window.setBigInt64(at, BigInt.asIntN(64, ~value), true);
    equal('setBigInt64', window.getBigUint64(at, true), BigInt.asUintN(64, ~value), [...bytes], at);
  },
  'wrapped patterns match the same'() {
    const atom = (depth) => pick([() => pick(['a', 'b', '.', '[ab]', '[^a]', '\\w', '\\d', '(?:\\b)', '0', '\\s']), () => '(?:' + pattern(depth - 1) + ')', () => '(?:' + pattern(depth - 1) + '|' + pattern(depth - 1) + ')'].slice(0, depth ? 3 : 1))();
    const pattern = (depth) => Array.from({ length: 1 + below(3) }, () => atom(depth) + pick(['', '', '', '?', '{0,2}', '{1,2}?', '??'])).join('');
    const source = pattern(2), text = Array.from({ length: below(14) }, () => pick(['a', 'b', '0', ' ', 'A'])).join(''), flags = pick(['', 'i', 's', 'u', 'm']);
    const found = (regex) => { const match = regex.exec(text); return match && [match[0], match.index]; }, expected = found(new RegExp(source, flags));
    equal('group', found(new RegExp('(' + source + ')', flags)), expected, source, flags, text);
    equal('or never', found(new RegExp('(?:' + source + ')|[]', flags)), expected, source, flags, text);
    equal('dead look', found(new RegExp('(?!(?!))(?:' + source + ')', flags)), expected, source, flags, text);
    equal('lookahead', (new RegExp('(?=(' + source + '))', flags).exec(text) || [null, null])[1], expected && expected[0], source, flags, text);
    const sticky = new RegExp(source, flags + 'y');
    let first = null;
    for (let i = 0; i <= text.length && !first; i++) { sticky.lastIndex = i; const match = sticky.exec(text); if (match) first = [match[0], match.index]; }
    equal('sticky scan', first, expected, source, flags, text);
  },
};

for (let round = 0; round < 40; round++) {
  for (const name in laws) {
    const before = state;
    try { laws[name](); } catch (error) { console.log(name, 'threw', String(error), 'from state', before); }
  }
}
