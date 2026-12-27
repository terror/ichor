import { useEffect, useRef, useState } from 'react';

import { PRESETS, SIDE, dotsSource } from '../lib/dots';
import { createSession } from '../lib/ichor';
import { useVisible } from '../lib/use-visible';

const BUDGET = 200_000;
const DELAY = 150;
const PATIENCE = 1000;

export function Dots({ module }: { module: WebAssembly.Module | null }) {
  const section = useRef<HTMLDivElement>(null);
  const visible = useVisible(section);
  const [code, setCode] = useState(PRESETS[0].code);
  const [sizes, setSizes] = useState<number[]>([]);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (module === null || !visible) {
      return;
    }

    let frame = 0;

    const timer = setTimeout(() => {
      const session = createSession(module, dotsSource(code), 'script');

      let drawn = performance.now();

      frame = requestAnimationFrame(function step() {
        session.advance(BUDGET);

        const lines = session.output();
        const texts = lines.map(({ parts }) => parts[0][1]);
        const failure = lines.findIndex(({ level }) => level === 'error');

        if (failure >= 0) {
          setProblem(texts[failure]);
          return;
        }

        if (texts.length > 0) {
          drawn = performance.now();
          setSizes(texts.at(-1)!.split(' ').map(Number));
          setProblem('');
        } else if (performance.now() - drawn > PATIENCE) {
          setProblem('Still running');
        }

        frame = requestAnimationFrame(step);
      });
    }, DELAY);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [code, module, visible]);

  return (
    <div
      ref={section}
      className='bg-field border-line grid grid-cols-[minmax(0,1fr)] gap-8 rounded-[10px] border p-5 md:grid-cols-[minmax(0,1fr)_340px]'
    >
      <div>
        <label className='text-haze font-mono text-[15px]'>
          (t, i, x, y) =&gt;
          <textarea
            value={code}
            rows={4}
            spellCheck={false}
            autoCapitalize='off'
            autoComplete='off'
            onChange={(event) => setCode(event.target.value)}
            className='bg-raised text-cream mt-3 block w-full resize-none rounded-[8px] p-3.5 text-[16px] leading-[1.6] sm:text-[15px]'
          />
        </label>
        <p
          role='status'
          className='text-rose mt-3 min-h-6 font-mono text-[14px] break-words'
        >
          {problem}
        </p>
        <div className='mt-3 flex flex-wrap gap-1'>
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type='button'
              aria-pressed={preset.code === code}
              onClick={() => setCode(preset.code)}
              className='tab'
            >
              {preset.name}
            </button>
          ))}
        </div>
        <p className='text-haze mt-5 max-w-[46ch] text-[15px] leading-[1.6]'>
          <code>t</code> is the time in seconds, <code>i</code> counts the dots,
          and <code>x</code> and <code>y</code> go from 0 to {SIDE - 1}. Return
          a size from -1 to 1. Negative dots are red.
        </p>
      </div>
      <svg
        aria-hidden='true'
        viewBox={`0 0 ${SIDE} ${SIDE}`}
        className='mx-auto w-full max-w-[340px]'
      >
        {sizes.map((size, index) => (
          <circle
            key={index}
            cx={(index % SIDE) + 0.5}
            cy={Math.floor(index / SIDE) + 0.5}
            r={Math.abs(size) / 220}
            className={size < 0 ? 'fill-rose' : 'fill-glow'}
          />
        ))}
      </svg>
    </div>
  );
}
