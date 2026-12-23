import { useState } from 'react';

import { INSTALL } from '../lib/install';
import { Commands } from './commands';

export function Install() {
  const [chosen, setChosen] = useState(INSTALL[0].name);
  const method = INSTALL.find(({ name }) => name === chosen)!;

  return (
    <>
      {INSTALL.length > 1 && (
        <div
          role='group'
          aria-label='How to install'
          className='mb-3 flex flex-wrap gap-5 font-mono text-[13px]'
        >
          {INSTALL.map(({ name }) => (
            <button
              key={name}
              type='button'
              aria-pressed={name === chosen}
              onClick={() => setChosen(name)}
              className='text-ink-3 hover:text-ink aria-pressed:text-ink transition-colors'
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <Commands key={chosen} lines={method.commands} />
      <p className='text-ink-3 mt-3 text-[14px] leading-[1.6]'>{method.note}</p>
    </>
  );
}
