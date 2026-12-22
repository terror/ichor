export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role='group'
      aria-label={label}
      className='border-line flex h-11 shrink-0 items-center gap-5 border-b px-4 font-mono text-[13px]'
    >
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
  );
}
