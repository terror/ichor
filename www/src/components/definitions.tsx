import type { ReactNode } from 'react';

const LOOKS = {
  code: {
    row: 'sm:grid-cols-[230px_minmax(0,1fr)]',
    term: 'font-mono text-[14px] leading-[24px]',
  },
  text: {
    row: 'sm:grid-cols-[200px_minmax(0,1fr)]',
    term: 'font-semibold',
  },
};

export function Definitions({
  items,
  label,
  look = 'text',
}: {
  items: [string, ReactNode][];
  label: string;
  look?: keyof typeof LOOKS;
}) {
  const { row, term } = LOOKS[look];

  return (
    <dl
      aria-label={label}
      className='border-line divide-line divide-y border-y text-[16px] leading-[1.5]'
    >
      {items.map(([name, text]) => (
        <div key={name} className={`grid gap-x-8 gap-y-1 py-3.5 ${row}`}>
          <dt className={term}>{name}</dt>
          <dd className='text-haze text-pretty'>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
