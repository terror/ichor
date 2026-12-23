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
    <div className='overflow-hidden rounded-[14px] shadow-[0_0_0_1px_#ffffff1a]'>
      <div className='border-line flex flex-wrap items-center justify-between gap-4 border-b p-4 sm:p-6'>
        <dl className='flex gap-8 sm:gap-12'>
          <div className='flex flex-col-reverse'>
            <dt className='text-ink-3 text-[14px]'>expressions</dt>
            <dd className='text-[30px] leading-tight font-[540] tracking-[-0.03em] tabular-nums sm:text-[40px]'>
              {ran.toLocaleString()}
            </dd>
          </div>
          <div className='flex flex-col-reverse'>
            <dt className='text-ink-3 text-[14px]'>different answers</dt>
            <dd
              className={`text-[30px] leading-tight font-[540] tracking-[-0.03em] tabular-nums sm:text-[40px] ${differed.length > 0 ? 'text-fault' : 'text-gold'}`}
            >
              {differed.length}
              {differed.length === KEPT && '+'}
            </dd>
          </div>
        </dl>
        <Button
          look='solid'
          disabled={module === null}
          onClick={() => setRunning(!running)}
        >
          {running ? 'Stop' : ran === 0 ? 'Start the duel' : 'Go on'}
        </Button>
      </div>
      <ul
        aria-label='Latest expressions'
        className='h-[204px] overflow-hidden py-3 font-mono text-[13px]'
      >
        {recent.length === 0 && (
          <li className='text-ink-3 px-4 leading-[30px] sm:px-6'>
            Nothing has run yet.
          </li>
        )}
        {recent.map((bout, index) => (
          <li
            key={index}
            className='flex h-[30px] items-center gap-4 px-4 sm:px-6'
          >
            <span className='text-ink-2 min-w-0 flex-1 truncate'>
              {bout.code}
            </span>
            <span className='text-gold max-w-[45%] truncate'>{bout.ichor}</span>
          </li>
        ))}
      </ul>
      {differed.length > 0 && (
        <ul
          aria-label='Different answers'
          className='border-line max-h-60 overflow-auto border-t py-2 font-mono text-[13px]'
        >
          {differed.map((bout, index) => (
            <li key={index} className='px-4 py-2 break-words sm:px-6'>
              {bout.code}
              <br />
              <span className='text-ink-3'>Ichor</span> {bout.ichor}
              <br />
              <span className='text-ink-3'>Browser</span> {bout.browser}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
