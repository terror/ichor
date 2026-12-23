import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [folder, output] = process.argv.slice(2);

const RULE = '// -----------------------------------------------------------------------------\n';

const DISPUTED = [/\bstatic \{.*\bfor await\b/, /\bimport \(/, /\bfromAsync\b/, /^let \[ , x = .*async function \*/];

const tests = readdirSync(folder)
  .filter((name) => name.endsWith('.js'))
  .map((name) => readFileSync(join(folder, name), 'utf8'))
  .map((source) => {
    const [head, tail = ''] = source.split('// Assertions\n');
    const expected = head.match(/^\/\/ \[THROWS\] (\w+)/)[1];
    const program = head.split('\n').slice(4).join('\n').trim();
    const assertions = tail
      .slice(tail.lastIndexOf(RULE) + RULE.length)
      .replace(/\}\)\(\);\s*$/, '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
    return { program, text: ['@ ' + expected, program, '//', ...assertions].join('\n') };
  })
  .filter(({ program }) => DISPUTED.every((pattern) => !pattern.test(program)))
  .map(({ text }) => text)
  .sort();

writeFileSync(output, `${tests.join('\n')}\n`);
