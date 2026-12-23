import { useState } from 'react';

export function Commands({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className='bg-raised relative rounded-[10px]'>
      <pre
        tabIndex={0}
        className='text-soft overflow-x-auto p-4 pr-20 font-mono text-[13px] leading-[1.8]'
      >
        {lines.join('\n')}
      </pre>
      <button
        type='button'
        onClick={copy}
        className='text-ink-3 hover:text-ink bg-raised absolute top-3 right-3 rounded-[6px] px-2 py-1 font-mono text-[13px] transition-colors'
      >
        <span aria-live='polite'>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}
