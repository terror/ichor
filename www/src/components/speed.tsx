import { useState } from 'react';

import {
  type Engine,
  MODES,
  OVERALL,
  isIchor,
  speedClaim,
  speedRanking,
  testNames,
} from '../lib/engines';
import { Button } from './button';
import { Ranking } from './ranking';
import { Panel } from './section';

const format = (score: number) => Math.round(score).toLocaleString();

export function Speed({ engines }: { engines: Engine[] }) {
  const [test, setTest] = useState(OVERALL);
  const [round, setRound] = useState(0);

  const names = testNames(engines);
  const measured = engines.filter((engine) => engine.octane !== null);

  return (
    <>
      <div className='mb-5 flex flex-wrap items-center gap-3 font-mono text-[13px]'>
        <label className='border-line-strong flex h-9 items-center rounded-[8px] border px-3'>
          <span className='sr-only'>Test</span>
          <select
            value={test}
            onChange={(event) => setTest(event.target.value)}
            className='cursor-pointer bg-transparent'
          >
            {[OVERALL, ...names].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <Button onClick={() => setRound(round + 1)}>Race again</Button>
      </div>
      <div className='grid gap-3 md:grid-cols-2'>
        {MODES.map(({ mode, name }) => {
          const entries = speedRanking(engines, mode, test);
          const claim = speedClaim(engines, mode);

          return (
            <Panel key={mode}>
              <h3 className='mb-4 text-[17px] font-[540]'>{name}</h3>
              {entries.length === 0 ? (
                <p className='text-ink-3 text-[15px]'>No results.</p>
              ) : (
                <Ranking
                  key={`${test} ${round}`}
                  describe={({ score }) => format(score)}
                  entries={entries}
                  label={`${name}, ${test}`}
                  most={entries[0].score}
                />
              )}
              {claim !== null && (
                <p className='text-ink-2 mt-5 text-[15px] leading-[1.6]'>
                  {claim}
                </p>
              )}
            </Panel>
          );
        })}
      </div>
      <div
        tabIndex={0}
        role='region'
        aria-label='All scores'
        className='mt-3 overflow-x-auto rounded-[14px] shadow-[0_0_0_1px_#ffffff1a]'
      >
        <table className='w-full font-mono text-[13px] whitespace-nowrap'>
          <thead>
            <tr className='border-line border-b'>
              <th className='text-ink-3 px-4 py-3 text-left font-normal'>
                Test
              </th>
              {measured.map((engine) => (
                <th
                  key={engine.id}
                  className={`px-4 py-3 text-right font-normal ${isIchor(engine) ? 'text-gold' : 'text-ink-2'}`}
                >
                  {engine.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...names, OVERALL].map((name) => (
              <tr key={name} className='border-line border-b last:border-b-0'>
                <th className='text-ink-2 px-4 py-2 text-left font-normal'>
                  {name}
                </th>
                {measured.map(({ id, octane }) => {
                  const score =
                    name === OVERALL ? octane?.overall : octane?.tests[name];

                  return (
                    <td key={id} className='px-4 py-2 text-right tabular-nums'>
                      {score === undefined ? (
                        <span className='text-ink-3'>none</span>
                      ) : (
                        format(score)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
