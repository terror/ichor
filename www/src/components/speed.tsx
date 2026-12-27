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
import { Panel } from './panel';
import { Ranking } from './ranking';
import { Select } from './select';

const format = (score: number) => Math.round(score).toLocaleString();

export function Speed({ engines }: { engines: Engine[] }) {
  const [test, setTest] = useState(OVERALL);
  const [round, setRound] = useState(0);

  const names = testNames(engines);
  const measured = engines.filter((engine) => engine.octane !== null);

  return (
    <>
      <div className='mb-5 flex flex-wrap items-center gap-3'>
        <Select
          label='Test'
          options={[OVERALL, ...names]}
          value={test}
          onChange={setTest}
        />
        <Button onClick={() => setRound(round + 1)}>Race again</Button>
      </div>
      <div className='grid gap-4 md:grid-cols-2'>
        {MODES.map(({ mode, name }) => {
          const entries = speedRanking(engines, mode, test);
          const claim = speedClaim(engines, mode);

          return (
            <Panel key={mode} title={<h3>{name}</h3>}>
              <div className='p-5'>
                {entries.length === 0 ? (
                  <p className='text-dim text-[15px]'>No results.</p>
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
                  <p className='text-haze mt-5 text-[15px] leading-[1.6]'>
                    {claim}
                  </p>
                )}
              </div>
            </Panel>
          );
        })}
      </div>
      <div
        tabIndex={0}
        role='region'
        aria-label='All scores'
        className='bg-field border-line mt-4 overflow-x-auto rounded-[10px] border'
      >
        <table className='w-full text-[15px] whitespace-nowrap'>
          <thead>
            <tr className='border-line border-b'>
              <th className='text-dim px-5 py-3 text-left font-normal'>Test</th>
              {measured.map((engine) => (
                <th
                  key={engine.id}
                  className={`px-5 py-3 text-right font-normal ${isIchor(engine) ? 'text-glow' : 'text-haze'}`}
                >
                  {engine.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...names, OVERALL].map((name) => (
              <tr key={name} className='border-line border-b last:border-b-0'>
                <th className='text-haze px-5 py-2.5 text-left font-normal'>
                  {name}
                </th>
                {measured.map(({ id, octane }) => {
                  const score =
                    name === OVERALL ? octane?.overall : octane?.tests[name];

                  return (
                    <td
                      key={id}
                      className='px-5 py-2.5 text-right tabular-nums'
                    >
                      {score === undefined ? (
                        <span className='text-dim'>none</span>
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
