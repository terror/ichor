const OUTLINE =
  'M12 2C12 2 4.5 10.2 4.5 15a7.5 7.5 0 0 0 15 0C19.5 10.2 12 2 12 2Z';

export function Drop({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' aria-hidden='true'>
      <path className='fill-glow' d={OUTLINE} />
    </svg>
  );
}
