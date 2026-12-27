import { useState } from 'react';

import { INSTALL } from '../lib/install';
import { Commands } from './commands';
import { Tabs } from './tabs';

export function Install() {
  const [chosen, setChosen] = useState(INSTALL[0].name);
  const method = INSTALL.find(({ name }) => name === chosen)!;

  return (
    <>
      <Tabs
        label='How to install'
        options={INSTALL.map(({ name }) => ({ label: name, value: name }))}
        value={chosen}
        onChange={setChosen}
      />
      <div className='mt-4'>
        <Commands key={chosen} lines={method.commands} />
      </div>
      <p className='text-haze mt-4 max-w-[62ch] text-[15px] leading-[1.6]'>
        {method.note}
      </p>
    </>
  );
}
