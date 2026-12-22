import type { ReactNode } from 'react';

export function Choice<T extends string>({
  children,
  label,
  options,
  value,
  onChange,
}: {
  children?: ReactNode;
  label: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className='border-line flex h-11 shrink-0 items-center justify-between gap-5 border-b pr-2 pl-4 font-mono text-[13px]'>
      <div role='group' aria-label={label} className='flex h-full gap-5'>
        {options.map((option) => (
          <button
            key={option.value}
            type='button'
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className='text-ink-3 hover:text-ink aria-pressed:text-ink h-full transition-colors'
          >
            {option.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}
