import { expect, test } from 'bun:test';
import path from 'path';

import { SNIPPETS, askIchor } from './ahead';
import { PRESETS, dotsSource } from './dots';
import { duel } from './duel';
import { EXAMPLES } from './examples';
import { createSession } from './ichor';
import { play } from './play';
import { RACERS, Track } from './race';

const wasm = path.resolve(import.meta.dirname, '../../public/ichor.wasm');

const module = await WebAssembly.compile(await Bun.file(wasm).arrayBuffer());

test('every example runs without an error', async () => {
  for (const { source } of EXAMPLES) {
    const lines = await play(module, source);

    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter(({ level }) => level === 'error')).toEqual([]);
  }
}, 30_000);

test('Ichor runs every snippet', () => {
  for (const { answer, source } of SNIPPETS) {
    expect(askIchor(module, source)).toBe(answer);
  }
});

test('every preset draws', async () => {
  for (const { code } of PRESETS) {
    const session = createSession(module, dotsSource(code), 'script');

    await Bun.sleep(session.advance(200_000));
    session.advance(200_000);

    const sizes = session.output()[0].parts[0][1].split(' ').map(Number);

    expect(sizes.length).toBe(256);
    expect(sizes.every((size) => Math.abs(size) <= 100)).toBe(true);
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
