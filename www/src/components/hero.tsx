import { useRef, useState } from 'react';

import { pageUrl } from '../lib/links';
import { useProgram } from '../lib/use-program';
import { Console } from './console';
import { Editor, type EditorHandle } from './editor';
import { Panel } from './panel';

const PROGRAM = `const born = Temporal.PlainDate.from('1995-12-04');
const today = Temporal.Now.plainDateISO();
const age = born.until(today, {
  largestUnit: 'year',
});
const next = born.add({ years: age.years + 1 });

const weekday = (date) =>
  date.toLocaleString('en', { weekday: 'long' });

const long = { style: 'long' };

console.log('Born on a', weekday(born));
console.log('Age', age.toLocaleString('en', long));
console.log('Next birthday is on a', weekday(next));`;

export function Hero({
  failed,
  module,
}: {
  failed: boolean;
  module: WebAssembly.Module | null;
}) {
  const editor = useRef<EditorHandle>(null);
  const [source, setSource] = useState(PROGRAM);
  const { problems, run } = useProgram({ module, source });

  return (
    <header className='grid grid-cols-[minmax(0,1fr)] gap-12 md:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-16'>
      <div>
        <h1 className='heading text-[clamp(34px,4.4vw,50px)]'>
          A JavaScript engine written in Blood
        </h1>
        <p className='text-haze mt-5 max-w-[46ch] text-[18px] leading-[1.6] text-pretty'>
          Ichor is built from scratch in{' '}
          <a href='https://github.com/anomalyco/blood' className='link'>
            Blood
          </a>
          , from the parser down to the machine code. It is running on this
          page, so change the program and see what it prints.
        </p>
        <div className='mt-8 flex flex-wrap gap-3'>
          <a href={pageUrl('playground/')} className='button button-glow'>
            Playground
          </a>
          <a href={pageUrl('docs/')} className='button button-plain'>
            Documentation
          </a>
        </div>
        <p className='text-haze mt-8 max-w-[46ch] text-[15px] leading-[1.6]'>
          Ichor is young. Programs get the whole standard library, but no files,
          network or packages yet.
        </p>
      </div>
      <Panel className='self-start' title='Put your birthday in'>
        <Editor
          ref={editor}
          problems={problems}
          source={source}
          onChange={setSource}
        />
        <div className='border-line flex h-[112px] flex-col border-t'>
          {failed ? (
            <p className='text-haze p-5 text-[15px] leading-[1.6]'>
              The engine did not load, so nothing here will run. Reload the page
              to try again.
            </p>
          ) : (
            <Console
              run={run}
              source={source}
              onReveal={(span) => editor.current?.jump(span)}
            />
          )}
        </div>
      </Panel>
    </header>
  );
}
