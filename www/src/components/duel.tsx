import { useEffect, useState } from 'react';

import { type Bout, duel } from '../lib/duel';
import { Button } from './button';
import { Panel } from './panel';

const BATCH = 50;
const ROUND = 1000;

export function Duel({ module }: { module: WebAssembly.Module | null }) {
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [goal, setGoal] = useState(0);
  const [ran, setRan] = useState(0);
  const [differed, setDiffered] = useState<Bout[]>([]);

  useEffect(() => {
    if (module === null || ran >= goal) {
      return;
    }

    const timer = setTimeout(() => {
      const bouts = duel(module, seed + ran, BATCH);

      setRan(ran + BATCH);
      setDiffered([
        ...differed,
        ...bouts.filter(({ browser, ichor }) => browser !== ichor),
      ]);
    });

    return () => clearTimeout(timer);
  }, [differed, goal, module, ran, seed]);

  return (
    <div className='mt-8'>
      <p className='text-haze max-w-[62ch] text-[17px] leading-[1.6]'>
        Everywhere else the two should agree. This makes up random expressions
        and runs each one in both.
      </p>
      <div className='mt-5 flex flex-wrap items-center gap-x-5 gap-y-3'>
        <Button
          disabled={module === null || ran < goal}
          onClick={() => setGoal(goal + ROUND)}
        >
          Try 1,000 random expressions
        </Button>
        <p role='status' className='text-[15px] tabular-nums'>
          {ran > 0 &&
            `${ran.toLocaleString()} run, ${differed.length} different ${differed.length === 1 ? 'answer' : 'answers'}`}
        </p>
      </div>
      {differed.length > 0 && (
        <Panel className='mt-5'>
          <ul
            aria-label='Different answers'
            className='max-h-60 overflow-auto py-2 font-mono text-[14px]'
          >
            {differed.map(({ browser, code, ichor }, index) => (
              <li key={index} className='px-5 py-2 break-words'>
                {code}
                <br />
                <span className='text-haze'>Ichor</span> {ichor}
                <br />
                <span className='text-haze'>Your browser</span> {browser}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
