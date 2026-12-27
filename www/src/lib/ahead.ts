import { evaluate } from './evaluate';

export type Snippet = {
  name: string;
  text: string;
  source: string;
  answer: string;
};

export const SNIPPETS: Snippet[] = [
  {
    name: 'Decorators',
    text: 'Wrap a method where it is declared',
    source: `const loud = (method) => () => method().toUpperCase();

class Dog {
  @loud
  speak() { return 'woof'; }
}

new Dog().speak()`,
    answer: 'WOOF',
  },
  {
    name: 'Accessors',
    text: 'A field with a getter and a setter behind it',
    source: `class Counter {
  accessor count = 3;
}

'count' in Counter.prototype`,
    answer: 'true',
  },
  {
    name: 'Tail calls',
    text: 'A million calls deep without filling the stack',
    source: `'use strict';

const count = (n) => (n === 0 ? 'done' : count(n - 1));

count(1_000_000)`,
    answer: 'done',
  },
  {
    name: 'Chunks',
    text: 'Split any iterator into groups',
    source: `[1, 2, 3, 4, 5].values().chunks(2).toArray().join(' | ')`,
    answer: '1,2 | 3,4 | 5',
  },
  {
    name: 'Immutable buffers',
    text: 'Bytes that nothing can change',
    source: `const buffer = new Uint8Array([1, 2]).buffer;

buffer.transferToImmutable().immutable`,
    answer: 'true',
  },
  {
    name: 'Shadow realms',
    text: 'A second set of globals to run code in',
    source: `new ShadowRealm().evaluate('1 + 1')`,
    answer: '2',
  },
];

export function askIchor(module: WebAssembly.Module, source: string): string {
  return evaluate(
    module,
    `console.log(String((0, eval)(${JSON.stringify(source)})))`
  );
}

export function askBrowser(source: string): string {
  try {
    return String((0, eval)(source));
  } catch (error) {
    return String(error);
  }
}
