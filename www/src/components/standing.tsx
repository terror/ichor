import results from '../data/engines.json';
import { type Results, speedClaim } from '../lib/engines';
import { REPOSITORY, pageUrl } from '../lib/links';
import { SCORE } from '../lib/score';

const { engines } = results as Results;
const { complete, passed, total } = SCORE;

const ROWS = [
  {
    name: 'Correctness',
    text: `Passes ${complete ? `all ${total}` : `${passed} of ${total}`} tests in test262, the test suite of the JavaScript standard.`,
    url: `${REPOSITORY}/tree/master/test262`,
  },
  {
    name: 'Speed, compiled',
    text: speedClaim(engines, 'jit'),
    url: pageUrl('compare/'),
  },
  {
    name: 'Speed, interpreted',
    text: speedClaim(engines, 'interpreter'),
    url: pageUrl('compare/'),
  },
  {
    name: 'Testing',
    text: 'Random programs must print the same interpreted, compiled, and with the garbage collector running nonstop. Every night, results are compared with three other engines.',
    url: `${pageUrl('docs/')}contributing/testing/`,
  },
  {
    name: 'How it works',
    text: 'An interpreter, two compilers and a garbage collector, explained with one small program.',
    url: `${pageUrl('docs/')}inside/overview/`,
  },
  {
    name: 'What is missing',
    text: 'No network, no writing files, no packages from npm without bundling, and no stable way to embed it yet.',
    url: `${pageUrl('docs/')}reference/available/`,
  },
];

export function Standing() {
  return (
    <ul className='border-line divide-line divide-y border-y text-[16px] leading-[1.5]'>
      {ROWS.map(({ name, text, url }) => (
        <li key={name}>
          <a
            href={url}
            className='group grid gap-x-8 gap-y-1 py-3.5 sm:grid-cols-[170px_minmax(0,1fr)_auto]'
          >
            <span className='group-hover:text-glow font-semibold'>{name}</span>
            <span className='text-haze text-pretty'>{text}</span>
            <span
              aria-hidden='true'
              className='text-dim group-hover:text-glow hidden sm:block'
            >
              →
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
