const AsyncArrowFunction = (async () => {}).constructor;
const AsyncFunction = (async function () {}).constructor;
const AsyncGeneratorFunction = (async function* () {}).constructor;
const GeneratorFunction = (function* () {}).constructor;
const GeneratorPrototype = Object.getPrototypeOf(function* () {}).prototype;
const AsyncGeneratorPrototype = Object.getPrototypeOf(async function* () {}).prototype;

const $fail = (what, expected, actual) => console.log(`${what}: expected ${typeof expected} ${Object.prototype.toString.call(expected)}, got ${typeof actual} ${Object.prototype.toString.call(actual)}`);

const $constructs = (value) => {
  try {
    Reflect.construct(function () {}, [], value);
    return true;
  } catch {
    return false;
  }
};

const $assert = {
  sameValue(actual, expected) { if (!Object.is(actual, expected)) $fail('value', expected, actual); },
  callable(value) { if (typeof value !== 'function') $fail('callable', () => {}, value); },
  notCallable(value) { if (typeof value === 'function') $fail('not callable', {}, value); },
  constructable(value) { if (!$constructs(value)) $fail('constructor', class {}, value); },
  notConstructable(value) { if ($constructs(value)) $fail('not constructor', {}, value); },
};

const $delay = (check) => setTimeout(check, 100);

const $verifyProperty = (object, key, expected) => {
  const actual = Object.getOwnPropertyDescriptor(object, key);
  if (expected === undefined || actual === undefined) {
    if (expected !== actual) $fail(`property ${String(key)}`, expected, actual);
    return;
  }
  for (const name of Object.keys(expected)) if (!Object.is(actual[name], expected[name])) $fail(`${name} of ${String(key)}`, expected[name], actual[name]);
};
