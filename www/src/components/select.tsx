export function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className='relative'>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className='button button-plain cursor-pointer appearance-none pr-10'
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <svg
        aria-hidden='true'
        className='text-haze pointer-events-none absolute top-1/2 right-4 size-3 -translate-y-1/2'
        fill='none'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.75'
        viewBox='0 0 12 12'
      >
        <path d='M2.5 4.5 6 8l3.5-3.5' />
      </svg>
    </div>
  );
}
