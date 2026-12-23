import { useId } from 'react';

const OUTLINE =
  'M12 2C12 2 4.5 10.2 4.5 15a7.5 7.5 0 0 0 15 0C19.5 10.2 12 2 12 2Z';

export function Drop({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' aria-hidden='true'>
      <path className='fill-gold' d={OUTLINE} />
    </svg>
  );
}

export function Vessel({
  label,
  level,
  size,
}: {
  label: string;
  level: number;
  size: number;
}) {
  const clip = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      role='img'
      aria-label={label}
      className={level >= 1 ? 'animate-wobble' : ''}
    >
      <clipPath id={clip}>
        <path d={OUTLINE} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect
          width='24'
          height='21'
          y='2'
          className='fill-gold transition-transform duration-700 ease-out'
          style={{ transform: `translateY(${(1 - level) * 21}px)` }}
        />
      </g>
      <path d={OUTLINE} className='stroke-gold' fill='none' strokeWidth='0.7' />
    </svg>
  );
}
