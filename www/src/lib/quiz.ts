export type Question = { code: string; choices: string[]; reason: string };

export const QUESTIONS: Question[] = [
  {
    code: '[10, 9, 1].sort()',
    choices: ['[ 1, 9, 10 ]', '[ 1, 10, 9 ]', '[ 10, 9, 1 ]'],
    reason: 'Without a comparator, sort compares its items as text.',
  },
  {
    code: "['10', '10', '10'].map(parseInt)",
    choices: ['[ 10, 10, 10 ]', '[ 10, NaN, 2 ]', '[ 10, 10, 2 ]'],
    reason: 'map also passes the index, which parseInt takes as a base.',
  },
  {
    code: '0.1 + 0.2',
    choices: ['0.3', '0.30000000000000004', '0.30000000000000001'],
    reason: 'Neither number has an exact binary form.',
  },
  {
    code: 'Math.max() < Math.min()',
    choices: ['true', 'false', 'undefined'],
    reason: 'With nothing to compare, max is -Infinity and min is Infinity.',
  },
  {
    code: "'b' + 'a' + +'a' + 'a'",
    choices: ["'baaa'", "'baNaNa'", "'baundefineda'"],
    reason: "The lone + turns 'a' into a number, and it isn't one.",
  },
  {
    code: '018 - 015',
    choices: ['3', '5', '13'],
    reason: 'The 8 makes 018 decimal, but 015 is octal for 13.',
  },
  {
    code: '[] + {}',
    choices: ["'[object Object]'", "'[]{}'", 'NaN'],
    reason: 'Both sides become text, and an empty list becomes nothing.',
  },
  {
    code: 'new Date(2026, 1, 31).getDate()',
    choices: ['28', '31', '3'],
    reason: 'Months start at 0, so this is 31 February, which is 3 March.',
  },
];
