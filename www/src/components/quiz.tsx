import { useState } from 'react';

import { evaluate } from '../lib/evaluate';
import { codeUrl } from '../lib/links';
import { QUESTIONS } from '../lib/quiz';
import { Button } from './button';
import { Vessel } from './drop';

export function Quiz({ module }: { module: WebAssembly.Module | null }) {
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const { choices, code, reason } = QUESTIONS[at];
  const last = at === QUESTIONS.length - 1;

  const pick = (choice: string) => {
    if (module !== null) {
      const answer = evaluate(module, code);

      setPicked(choice);
      setAnswer(answer);
      setRight(right + Number(choice === answer));
    }
  };

  const next = () => {
    setAt(last ? 0 : at + 1);
    setRight(last ? 0 : right);
    setAnswer(null);
    setPicked(null);
  };

  return (
    <div
      role='group'
      aria-label='Quiz'
      className='grid items-center gap-6 rounded-[14px] p-5 text-left shadow-[0_0_0_1px_#ffffff1a] sm:grid-cols-[1fr_auto] sm:p-7'
    >
      <div className='min-w-0'>
        <p className='text-ink-3 font-mono text-[13px]'>
          {at + 1} of {QUESTIONS.length}. What does this give you?
        </p>
        <pre className='mt-3 font-mono text-[17px] break-words whitespace-pre-wrap sm:text-[22px]'>
          {code}
        </pre>
        <div className='mt-5 flex flex-wrap gap-2'>
          {choices.map((choice) => (
            <button
              key={choice}
              type='button'
              disabled={module === null || answer !== null}
              onClick={() => pick(choice)}
              className={`min-h-10 rounded-[8px] border px-3.5 py-2 text-left font-mono text-[14px] transition-colors ${
                answer === null
                  ? 'border-line-strong enabled:hover:border-gold enabled:hover:text-gold'
                  : choice === answer
                    ? 'border-gold text-gold'
                    : choice === picked
                      ? 'border-fault text-fault line-through'
                      : 'border-line text-ink-3'
              }`}
            >
              {choice}
            </button>
          ))}
        </div>
        <div className='mt-4 flex min-h-16 flex-wrap items-center justify-between gap-x-5 gap-y-3'>
          <p
            role='status'
            className='text-ink-2 min-w-0 flex-1 basis-60 text-[15px] leading-[1.55]'
          >
            {answer === null ? (
              <span className='text-ink-3'>
                Pick one. Ichor runs the code and settles it.
              </span>
            ) : (
              <>
                {picked === answer ? 'Right. ' : 'No. '}
                {reason} {last && `That's ${right} of ${QUESTIONS.length}. `}
                <a
                  href={codeUrl(code)}
                  className='text-soft hover:text-ink underline underline-offset-4'
                >
                  Open in the playground
                </a>
              </>
            )}
          </p>
          {answer !== null && (
            <Button onClick={next}>{last ? 'Start again' : 'Next'}</Button>
          )}
        </div>
      </div>
      <div className='hidden sm:block'>
        <Vessel
          label={`${right} right answers`}
          level={right / QUESTIONS.length}
          size={150}
        />
      </div>
    </div>
  );
}
