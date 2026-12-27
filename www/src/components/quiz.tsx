import { useState } from 'react';

import { evaluate } from '../lib/evaluate';
import { codeUrl } from '../lib/links';
import { QUESTIONS } from '../lib/quiz';
import { Button } from './button';
import { Vessel } from './drop';
import { Panel } from './panel';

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
    <div role='group' aria-label='Quiz'>
      <Panel title={`Question ${at + 1} of ${QUESTIONS.length}`}>
        <div className='grid items-center gap-8 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:pr-10'>
          <div className='min-w-0'>
            <pre className='font-mono text-[17px] break-words whitespace-pre-wrap sm:text-[22px]'>
              {code}
            </pre>
            <div className='mt-5 flex flex-wrap gap-2'>
              {choices.map((choice) => (
                <button
                  key={choice}
                  type='button'
                  disabled={module === null || answer !== null}
                  onClick={() => pick(choice)}
                  className={`min-h-11 rounded-[8px] border px-4 py-2 text-left font-mono text-[15px] transition-colors ${
                    answer === null
                      ? 'border-edge bg-raised enabled:hover:border-glow enabled:hover:text-glow'
                      : choice === answer
                        ? 'border-glow text-glow'
                        : choice === picked
                          ? 'border-rose text-rose line-through'
                          : 'border-line text-dim'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
            <div className='mt-4 flex min-h-16 flex-wrap items-center justify-between gap-x-5 gap-y-3'>
              <p
                role='status'
                className='text-haze min-w-0 flex-1 basis-60 text-[15px] leading-[1.55]'
              >
                {answer === null ? (
                  'Pick a result, and Ichor runs the code.'
                ) : (
                  <>
                    {picked === answer ? 'Right. ' : 'No. '}
                    {reason}{' '}
                    {last && `That's ${right} of ${QUESTIONS.length}. `}
                    <a href={codeUrl(code)} className='link'>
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
              size={130}
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}
