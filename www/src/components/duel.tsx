import { useEffect, useState } from 'react';

import { type Bout, duel } from '../lib/duel';
import { Button } from './button';

const BATCH = 25;
const SHOWN = 6;
const KEPT = 20;

type Tally = { ran: number; recent: Bout[]; differed: Bout[] };

const NOTHING: Tally = { ran: 0, recent: [], differed: [] };

function add(tally: Tally, bouts: Bout[]): Tally {
  const differed = bouts.filter((bout) => bout.ichor !== bout.browser);

  return {
    ran: tally.ran + bouts.length,
    recent: bouts.slice(0, SHOWN),
    differed: [...tally.differed, ...differed].slice(0, KEPT),
  };
}

export function Duel({ module }: { module: WebAssembly.Module | null }) {
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [running, setRunning] = useState(false);
  const [tally, setTally] = useState(NOTHING);

  useEffect(() => {
    if (module === null || !running) {
      return;
    }

    const timer = setTimeout(() => {
      setTally(add(tally, duel(module, seed + tally.ran, BATCH)));
    }, 120);

    return () => clearTimeout(timer);
  }, [module, running, seed, tally]);

  const { differed, ran, recent } = tally;

  return (
    <div className='bg-field border-line overflow-hidden rounded-[10px] border'>
      <div className='border-line flex flex-wrap items-center justify-between gap-4 border-b p-5'>
        <dl className='flex gap-8 sm:gap-12'>
          <div className='flex flex-col-reverse'>
            <dt className='text-haze text-[15px]'>expressions</dt>
            <dd className='text-[30px] leading-tight font-bold tracking-[-0.02em] tabular-nums sm:text-[40px]'>
              {ran.toLocaleString()}
            </dd>
          </div>
          <div className='flex flex-col-reverse'>
            <dt className='text-haze text-[15px]'>different answers</dt>
            <dd
              className={`text-[30px] leading-tight font-bold tracking-[-0.02em] tabular-nums sm:text-[40px] ${differed.length > 0 ? 'text-rose' : 'text-glow'}`}
            >
              {differed.length}
              {differed.length === KEPT && '+'}
            </dd>
          </div>
        </dl>
        <Button
          look='glow'
          disabled={module === null}
          onClick={() => setRunning(!running)}
        >
          {running ? 'Stop' : ran === 0 ? 'Start' : 'Go on'}
        </Button>
      </div>
      <ul
        aria-label='Latest expressions'
        className='h-[204px] overflow-hidden py-3 font-mono text-[14px]'
      >
        {recent.length === 0 && (
          <li className='text-haze px-5 font-sans text-[15px] leading-[30px]'>
            Nothing has run yet.
          </li>
        )}
        {recent.map((bout, index) => (
          <li key={index} className='flex h-[30px] items-center gap-4 px-5'>
            <span className='text-haze min-w-0 flex-1 truncate'>
              {bout.code}
            </span>
            <span className='text-glow max-w-[45%] truncate'>{bout.ichor}</span>
          </li>
        ))}
      </ul>
      {differed.length > 0 && (
        <ul
          aria-label='Different answers'
          className='border-line max-h-60 overflow-auto border-t py-2 font-mono text-[14px]'
        >
          {differed.map((bout, index) => (
            <li key={index} className='px-5 py-2 break-words'>
              {bout.code}
              <br />
              <span className='text-dim'>Ichor</span> {bout.ichor}
              <br />
              <span className='text-dim'>Browser</span> {bout.browser}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
