import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { createInspect } from '../lib/ichor';
import { pageUrl } from '../lib/links';
import { Runner } from '../lib/runner';
import { Console } from './console';
import { Editor, type EditorHandle } from './editor';
import { Panel } from './panel';

const DELAY = 200;
const LIMIT = 5000;

const PROGRAM = `function* fibonacci() {
  let [a, b] = [0, 1];

  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

const even = fibonacci()
  .filter((n) => n % 2 === 0)
  .take(8);

console.log(even.toArray());`;

export function Hero({
  failed,
  module,
}: {
  failed: boolean;
  module: WebAssembly.Module | null;
}) {
  const editor = useRef<EditorHandle>(null);
  const [runner] = useState(() => new Runner());
  const run = useSyncExternalStore(runner.subscribe, runner.snapshot);
  const [source, setSource] = useState(PROGRAM);

  const inspect = useMemo(
    () => (module === null ? null : createInspect(module)),
    [module]
  );

  const problems = useMemo(
    () => inspect?.(source, 'script').errors ?? [],
    [inspect, source]
  );

  useEffect(() => runner.close, [runner]);

  useEffect(() => {
    if (module === null) {
      return;
    }

    const start = setTimeout(
      () => runner.start({ module, source, kind: 'script' }),
      DELAY
    );

    const stop = setTimeout(runner.stop, DELAY + LIMIT);

    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [module, runner, source]);

  return (
    <header className='grid grid-cols-[minmax(0,1fr)] gap-12 md:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-16'>
      <div>
        <h1 className='heading text-[clamp(34px,4.4vw,50px)]'>
          A JavaScript engine written in Blood
        </h1>
        <p className='text-haze mt-5 max-w-[46ch] text-[18px] leading-[1.6] text-pretty'>
          Ichor is built from scratch, from the parser down to the machine code.
          It is running on this page, so change the program and see what it
          prints.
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
      <Panel className='self-start' title='Edit this program'>
        <Editor
          ref={editor}
          initial={PROGRAM}
          problems={problems}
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
