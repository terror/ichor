import { useMemo, useState } from 'react';

import { SNIPPETS, askBrowser, askIchor } from '../lib/ahead';
import { Code } from './code';
import { Duel } from './duel';
import { Panel } from './panel';

function Answer({
  name,
  right,
  text,
}: {
  name: string;
  right: boolean;
  text: string;
}) {
  return (
    <div className='border-line grid gap-x-6 gap-y-1 border-t px-5 py-3.5 sm:grid-cols-[130px_minmax(0,1fr)]'>
      <dt className='text-haze text-[15px]'>{name}</dt>
      <dd
        className={`font-mono text-[15px] break-words ${right ? 'text-glow' : 'text-rose'}`}
      >
        {text}
      </dd>
    </div>
  );
}

export function Ahead({ module }: { module: WebAssembly.Module | null }) {
  const [current, setCurrent] = useState(0);

  const theirs = useMemo(
    () => SNIPPETS.map(({ source }) => askBrowser(source)),
    []
  );

  const ours = useMemo(
    () =>
      module === null
        ? null
        : SNIPPETS.map(({ source }) => askIchor(module, source)),
    [module]
  );

  const { answer, source } = SNIPPETS[current];

  const passed = SNIPPETS.filter(
    ({ answer }, index) => theirs[index] === answer
  ).length;

  return (
    <>
      <p className='mb-5 text-[17px] font-semibold'>
        Your browser runs {passed} of these {SNIPPETS.length}.
      </p>
      <div className='grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,370px)_minmax(0,1fr)] lg:gap-10'>
        <ul>
          {SNIPPETS.map(({ name, text }, index) => (
            <li key={name}>
              <button
                type='button'
                aria-pressed={index === current}
                onClick={() => setCurrent(index)}
                className='group text-haze hover:text-cream aria-pressed:bg-raised w-full rounded-[8px] px-3 py-2.5 text-left'
              >
                <span className='text-cream group-aria-pressed:text-glow block text-[17px] font-semibold'>
                  {name}
                </span>
                <span className='block text-[15px]'>{text}</span>
              </button>
            </li>
          ))}
        </ul>
        <Panel>
          <Code className='min-h-[215px] p-5' source={source} />
          <dl aria-label='Answers'>
            <Answer
              name='Ichor'
              right={ours === null || ours[current] === answer}
              text={ours?.[current] ?? ''}
            />
            <Answer
              name='Your browser'
              right={theirs[current] === answer}
              text={theirs[current]}
            />
          </dl>
        </Panel>
      </div>
      <Duel module={module} />
    </>
  );
}
