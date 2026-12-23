import { evaluate } from './evaluate';

export type Bout = { code: string; ichor: string; browser: string };

const ATOMS = [
  '0',
  '-0',
  '1',
  '7',
  '-3',
  '0.1',
  '1.5',
  '255',
  '1e21',
  'NaN',
  'Infinity',
  "''",
  "'a'",
  "'10'",
  "' 7 '",
  "'foo bar'",
  "'straße'",
  "'e\\u0301'",
  "'🩸'",
  'true',
  'false',
  'null',
  'undefined',
  '[]',
  '[3, 1, 2]',
  "['b', , 'a']",
  '({ foo: 1 })',
  '12n',
];

const OPERATORS = [
  '+',
  '-',
  '*',
  '/',
  '%',
  '&',
  '|',
  '^',
  '<<',
  '>>',
  '>>>',
  '<',
  '>=',
  '==',
  '===',
];

const TEXT_CALLS = [
  'toUpperCase()',
  'slice(-2)',
  'slice(1, 4)',
  'at(-1)',
  "split('')",
  "split('o')",
  "padStart(9, 'ab')",
  "replaceAll('a', '$&$&')",
  'trim()',
  "indexOf('a')",
  'codePointAt(0)',
  "normalize('NFC')",
  'match(/(\\w)(\\d)?/)',
  "replace(/o+|(\\d)/g, '[$1]')",
  'repeat(2)',
  'isWellFormed()',
];

const LIST_CALLS = [
  'sort()',
  'toReversed()',
  "join('-')",
  'indexOf(undefined)',
  'includes(undefined)',
  'flat()',
  'map(Number)',
  'map(parseInt)',
  'filter(Boolean)',
  'findLastIndex(Boolean)',
  'toSpliced(1, 1, 9)',
  'reduce((sum, item) => sum + item)',
];

const WRAPPERS = [
  'typeof ',
  '!',
  '-',
  '~',
  'Number',
  'String',
  'BigInt',
  'parseFloat',
  'Math.trunc',
  'Math.round',
  'Math.sign',
  'Math.fround',
  'Math.clz32',
  'JSON.stringify',
  'Object.keys',
  'Array.from',
];

const PRELUDE = `const show = (value) => {
  if (Object.is(value, -0)) return '-0';
  if (typeof value === 'bigint') return value + 'n';
  if (Array.isArray(value)) return '[' + Array.from(value, show).join(', ') + ']';
  return typeof value === 'object' || typeof value === 'string' ? JSON.stringify(value) : String(value);
};

const attempt = (run) => {
  try {
    return show(run());
  } catch (error) {
    return error.name;
  }
};
`;

function random(seed: number) {
  let state = seed;

  return (limit: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) % limit;
  };
}

export function expressions(seed: number, count: number): string[] {
  const below = random(seed);
  const pick = (choices: readonly string[]) => choices[below(choices.length)];

  const make = (depth: number): string => {
    if (depth === 0) {
      return pick(ATOMS);
    }

    switch (below(6)) {
      case 0:
        return `${pick(WRAPPERS)}(${make(depth - 1)})`;
      case 1:
        return `String(${make(depth - 1)}).${pick(TEXT_CALLS)}`;
      case 2:
        return `[${make(depth - 1)}, ${make(depth - 1)}].${pick(LIST_CALLS)}`;
      case 3:
        return `(${make(depth - 1)} ? ${make(depth - 1)} : ${make(depth - 1)})`;
      default:
        return `(${make(depth - 1)} ${pick(OPERATORS)} ${make(depth - 1)})`;
    }
  };

  return Array.from({ length: count }, () => make(1 + below(3)));
}

export function duel(
  module: WebAssembly.Module,
  seed: number,
  count: number
): Bout[] {
  const codes = expressions(seed, count);
  const list = codes.map((code) => `attempt(() => ${code})`).join(',\n');
  const results = `JSON.stringify([\n${list}\n])`;

  const browser: string[] = JSON.parse(
    new Function(`${PRELUDE}\nreturn ${results}`)()
  );

  const ichor: string[] = JSON.parse(
    evaluate(module, `${PRELUDE}\nconsole.log(${results})`)
  );

  return codes.map((code, index) => ({
    code,
    ichor: ichor[index],
    browser: browser[index],
  }));
}
