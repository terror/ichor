import { useState } from 'react';

import { Panel } from './panel';

export function Commands({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Panel className='relative'>
      <pre
        tabIndex={0}
        className='overflow-x-auto p-5 pr-24 font-mono text-[15px] leading-[1.65] focus-visible:-outline-offset-2'
      >
        {lines.join('\n')}
      </pre>
      <button
        type='button'
        onClick={copy}
        className='text-haze hover:text-cream bg-field hover:bg-raised absolute top-3.5 right-3 min-h-9 rounded-[6px] px-3 text-[14px] font-semibold'
      >
        <span aria-live='polite'>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </Panel>
  );
}
