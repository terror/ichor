import { expect, test } from 'bun:test';
import path from 'path';

import { duel } from './duel';
import { evaluate } from './evaluate';
import { QUESTIONS } from './quiz';
import { RACERS, Track } from './race';
import { shapeTree } from './shapes';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const module = await WebAssembly.compile(await Bun.file(wasm).arrayBuffer());

test('every question offers the right answer', () => {
  for (const { choices, code } of QUESTIONS) {
    expect(choices).toContain(evaluate(module, code));
  }
});

test('every racer sorts', () => {
  const track = new Track([3, 1, 4, 1, 5, 9, 2, 6]);

  track.run(module);

  while (track.snapshot().state === 'running') {
    track.advance(5);
  }

  expect(track.snapshot().lanes.map(({ bars }) => bars)).toEqual(
    RACERS.map(() => [1, 1, 2, 3, 4, 5, 6, 9])
  );
});

test('random expressions agree with the host engine', () => {
  for (let seed = 0; seed < 100; seed++) {
    expect(
      duel(module, seed, 25).filter(({ browser, ichor }) => browser !== ichor)
    ).toEqual([]);
  }
});

test('objects share shapes up to their first difference', () => {
  expect(
    shapeTree([
      ['x', 'y'],
      ['x', 'z'],
    ]).map(({ path }) => path)
  ).toEqual(['{}', '{} › x', '{} › x › y', '{} › x › z']);
});
