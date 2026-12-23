import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [program, start, count, ...specifications] = process.argv.slice(2);

const engines = specifications.map((specification) => {
  const at = specification.indexOf('=');
  return { name: specification.slice(0, at), command: specification.slice(at + 1).split(' ') };
});

const folder = mkdtempSync(join(tmpdir(), 'ichor-compare-'));
const source = readFileSync(program, 'utf8');

function run({ command }, prefix) {
  const path = join(folder, 'program.js');
  writeFileSync(path, prefix + source);
  const { stdout, stderr, status, signal } = spawnSync(command[0], [...command.slice(1), path], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 60_000 });
  if (stdout === '') console.log(`${command[0]} printed nothing: ${signal ?? status} ${stderr.slice(0, 1000)}`);
  return stdout.split('\n').filter((line) => line !== '');
}

const numbered = (lines) => new Map(lines.filter((line) => /^\d+ (call|new) /.test(line)).map((line) => [line.split(' ', 1)[0], line]));

const lists = engines.map((engine) => new Set(run(engine, 'const SEED = 0;\n')));
const paths = [...lists[0]].filter((path) => lists.every((list) => list.has(path)));

const EXPLAINED = [/America\/Sao_Paulo/, /^\d+ call (sloppy|strict) .*\bwith \(/];

const groups = new Map();
let explained = 0;
let compared = 0;
let stopped = 0;

for (let seed = Number(start); seed < Number(start) + Number(count); seed++) {
  const outputs = engines.map((engine) => numbered(run(engine, `const SEED = ${seed}, PATHS = ${JSON.stringify(paths.join('\n'))};\n`)));
  if (outputs[0].size < Math.min(...outputs.slice(1).map((output) => output.size))) {
    stopped++;
    console.log(`seed ${seed}: ${engines[0].name} stopped after ${outputs[0].size} calls, before ${[...outputs[1].values()][outputs[0].size]}`);
  }
  for (let round = 0; round < 700; round++) {
    const [ours, ...others] = outputs.map((output) => output.get(String(round)));
    if (ours === undefined || others.includes(undefined)) continue;
    compared++;
    const agreed = others.every((line) => line === others[0]);
    const matched = others.includes(ours);
    if (agreed && matched) continue;
    if (agreed && EXPLAINED.some((pattern) => pattern.test(ours))) {
      explained++;
      continue;
    }
    const path = (others[0] ?? ours ?? '').split(' ').slice(1, 3).join(' ');
    const key = `${agreed ? 'alone' : matched ? 'disputed' : 'split'} ${path}`;
    if (!groups.has(key)) groups.set(key, { count: 0, example: [`seed ${seed}`, ...[ours, ...others].map((line, i) => `  ${engines[i].name.padEnd(6)} ${line ?? 'nothing'}`)] });
    groups.get(key).count++;
  }
}

rmSync(folder, { recursive: true });

for (const [key, { count, example }] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) console.log(`${key}: ${count}\n${example.join('\n')}`);

console.log(`compared ${compared} calls of ${paths.length} functions, ${groups.size} kinds differ, ${explained} explained`);

process.exit(compared === 0 || stopped > 0 || [...groups.keys()].some((key) => key.startsWith('alone')) ? 1 : 0);
