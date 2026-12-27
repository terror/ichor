import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

const [program, start, count, ...specifications] = process.argv.slice(2);

const engines = specifications.map((specification) => {
  const at = specification.indexOf('=');
  return { name: specification.slice(0, at), command: specification.slice(at + 1).split(' ') };
});

const folder = mkdtempSync(join(tmpdir(), 'ichor-compare-'));
const source = readFileSync(program, 'utf8');

const jobs = Number(process.env.JOBS ?? availableParallelism());
const waiting = [];
const broken = new Set();
let running = 0;

async function run({ name, command }, prefix, seed) {
  if (running === jobs) await new Promise((resolve) => waiting.push(resolve));
  else running++;
  const path = join(folder, `${name}-${seed}.js`);
  writeFileSync(path, `(0, eval)(${JSON.stringify(prefix + source)});\nconsole.log('finished');\n`);
  return new Promise((resolve) => {
    const child = spawn(command[0], [...command.slice(1), path], { stdio: ['ignore', 'pipe', 'pipe'], timeout: 120_000, killSignal: 'SIGKILL' });
    const chunks = [];
    const errors = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => errors.push(chunk));
    child.on('close', (status, signal) => {
      rmSync(path);
      if (waiting.length > 0) waiting.shift()();
      else running--;
      const output = Buffer.concat(chunks).toString('utf8');
      if (!/^finished$/m.test(output)) {
        broken.add(`${name} ${seed}`);
        console.log(`seed ${seed}: ${name} ended with ${signal ?? status} ${Buffer.concat(errors).toString('utf8').slice(0, 1000)}`);
      }
      resolve(output.split('\n').filter((line) => line !== '' && line !== 'finished'));
    });
  });
}

const numbered = (lines) => new Map(lines.filter((line) => /^\d+ /.test(line)).map((line) => [line.split(' ', 1)[0], line]));

const lists = (await Promise.all(engines.map((engine) => run(engine, 'const SEED = 0;\n', 0)))).map((lines) => new Set(lines));
const paths = [...lists[0]].filter((path) => lists.every((list) => list.has(path)));

const version = readFileSync(join(import.meta.dirname, '../justfile'), 'utf8').match(/^cldr-version := '(\d+)/m)[1];
const dated = lists.slice(1).map((list) => [...list].some((line) => line.startsWith('cldr ') && line.split(' ')[1].split('.')[0] !== version));

const EXPLAINED = [
  [/ Number\.prototype\.toString /, /=> "-?[\da-z.]{12,}"/],
  [/America\/Sao_Paulo/],
  [/ call syntax .*@.* => accepted$/],
  [/^\d+ call (sloppy|strict) .*\bwith \(/],
  [/ DisplayNames\.of .*"region".*\("(AN|DD|FX|NT|SU|TP|YU|CS)"\)/],
  [/ Segmenter\..*granularity: "word".*[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff]/],
  [/(PluralRules|RelativeTimeFormat|compact|unit|currencyDisplay: "name").*[^\d.](\d{16,}|[\d.]+e\+(1[6-9]|[2-9]\d|\d{3}))/],
  [/ PluralRules\.selectRange .*\((.*), \1\)/],
  [/ RelativeTimeFormat\.format.*numeric: "auto".*\(-?(\d*\.\d+|[\d.]+e-\d+),/],
  [/(timeZoneName|timeStyle: "(full|long)").*\((-|\+|0|1[0-8]|19[0-6])/],
  [/(calendar: "|-ca-)(?!gregory).*\((-|0)/],
  [/iso8601/i, /firstDay/],
  [/ (DateTimeFormat|Temporal)\.(resolvedOptions|format|toLocale).*(chinese|dangi)/],
  [/ Locale\.getCollations /, /searchjl/],
  [/ Locale\.getCalendars .*-rg-/i],
  [/aa-saaho/],
  [/islamic-rgsa/],
  [/ DateTimeFormat\.formatRange.*timeZoneName/],
  [/ DisplayNames\.of .*"language".*\("(und|sl-rozaj)/i],
  [/ NumberFormat\.formatRange(ToParts)? "mk/],
  [/minimumFractionDigits: 100/],
  [/ "my\b.*currencyDisplay: "name"/],
  [/ Temporal\..* "haw/],
  [/ Segmenter\..*granularity: "word".*\u200d/],
  [/ NumberFormat\.formatRange.*signDisplay: "never"/],
  [/roundingIncrement: \d\d+/, /[\d ,.]{16}/],
  [/ NumberFormat\.formatRange.*Infinity/i],
  [/ (DateTimeFormat|Temporal)\..*zh-(Hant-)?(HK|MO|TW)/i],
  [/ (DateTimeFormat|Temporal)\./, /├/],
  [/^/, /\\ud8[0-9a-f]{2}(?!\\ud[c-f])/],
  [/^/, /standart onluq/],
];

const SAME = [
  [/^/, /\u2009/g, ' '],
  [/ call (sloppy|strict) .*(\[|, ),/, / done ; value ;/g, ' done ;'],
  [/ DateTimeFormat\.resolvedOptions /, /timeZone: "(Etc\/)?(UTC|GMT)"/g, ''],
  [/ DurationFormat\.resolvedOptions /, /hours: "2-digit"/, 'hours: "numeric"'],
  [/ DurationFormat\./, /(?<=\p{Nd})[.:٫](?=\p{Nd}{2}(?!\p{Nd}))/gu, ':'],
  [/ DurationFormat\./, /(?<![\p{Nd}:])\p{Nd}(?=\p{Nd}:\p{Nd}{2})/gu, ''],
  [/ DurationFormat\.formatToParts /, /literal\W+[.:٫]\W+/g, ''],
  [/ DurationFormat\.formatToParts /, /(?<=integer\/hour\W+)\p{Nd}(?=\p{Nd}\W)/gu, ''],
  [/ NumberFormat\.formatRangeToParts .*currency/, /@\w+/g, ''],
  [/ (DateTimeFormat|Temporal|Date)\..*(timeStyle|hour12|hourCycle|-hc-)/, /(?<!\p{Nd})[0٠۰०০੦૦୦௦౦೦൦๐໐༠၀០᠐０߀᱐꯰𞥐𝟢🯰](?=\p{Nd}(:| h |\W+ literal\W+(:| h )))/gu, ''],
];

const coarse = (line) => line.replace(/ => (?!throws)(.).*$/s, ' => $1');

function comparable(ours, others) {
  const lines = [ours, ...others].map((line) => SAME.reduce((text, [call, pattern, plain]) => (call.test(text) ? text.replace(pattern, plain) : text), line));
  return lines.slice(1).map((line, i) => (dated[i] && coarse(line) === coarse(lines[0]) ? lines[0] : line)).concat(lines[0]);
}

const isExplained = (lines) => EXPLAINED.some(([call, result]) => call.test(lines[0]) && (result === undefined || lines.some((line) => result.test(line.slice(line.indexOf(' => '))))));

const missing = [...lists[1]].filter((line) => !line.startsWith('cldr ') && !lists[0].has(line) && lists.slice(1).every((list) => list.has(line)));

const groups = new Map();
const verdicts = new Map();
let explained = 0;
let compared = 0;
let stopped = 0;

function judge(ours, others) {
  const names = engines.slice(1).map(({ name }) => name);
  const votes = Map.groupBy(others.keys(), (i) => others[i]);
  if (!votes.has(ours)) return votes.size === 1 ? 'alone' : Math.max(...[...votes.values()].map((voters) => voters.length)) * 2 > others.length ? 'outvoted' : 'split';
  if (votes.size === 1) return 'agreed';
  const odd = names.filter((_, i) => others[i] !== ours);
  return odd.length * 2 < names.length ? 'lone ' + odd.join('+') : 'disputed';
}

async function compare(seed) {
  const prefix = `const SEED = ${seed}, PATHS = ${JSON.stringify(paths.join('\n'))};\n`;
  const runs = await Promise.all(engines.map((engine) => run(engine, prefix, seed)));
  const outputs = runs.map(numbered);
  const [mine, ...theirs] = outputs;
  if (broken.has(`${engines[0].name} ${seed}`)) stopped++;
  else if (mine.size < Math.min(...theirs.map((output) => output.size))) {
    stopped++;
    console.log(`seed ${seed}: ${engines[0].name} stopped after ${mine.size} calls, before ${[...theirs[0].values()][mine.size]}`);
  }
  for (const [round, ours] of mine) {
    const others = theirs.map((output) => output.get(round));
    if (others.includes(undefined)) continue;
    compared++;
    const judged = comparable(ours, others);
    const verdict = judge(judged.pop(), judged);
    verdicts.set(verdict, (verdicts.get(verdict) ?? 0) + 1);
    if (verdict === 'agreed' || verdict.startsWith('lone ')) continue;
    if (isExplained([ours, ...others])) {
      explained++;
      continue;
    }
    const key = `${verdict} ${ours.split(' ').slice(1, 3).join(' ')}`;
    if (!groups.has(key)) groups.set(key, { count: 0, example: [`seed ${seed}`, ...[ours, ...others].map((line, i) => `  ${engines[i].name.padEnd(6)} ${line}`)] });
    groups.get(key).count++;
  }
}

const seeds = Array.from({ length: Number(count) }, (_, i) => Number(start) + i);

await Promise.all(Array.from({ length: Math.min(seeds.length, jobs) }, async () => {
  while (seeds.length > 0) await compare(seeds.shift());
}));

rmSync(folder, { recursive: true });

for (const [key, { count, example }] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) console.log(`${key}: ${count}\n${example.join('\n')}`);

for (const line of missing) console.log(`${engines[0].name} lacks ${line}`);

console.log(`compared ${compared} calls, ${[...verdicts].map(([verdict, count]) => `${count} ${verdict}`).join(', ')}, ${explained} explained, ${groups.size} kinds differ`);

process.exit(compared === 0 || stopped > 0 || missing.length > 0 || [...groups.keys()].some((key) => /^(alone|outvoted|split) /.test(key)) ? 1 : 0);
