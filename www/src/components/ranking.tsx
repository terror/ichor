import { type Entry, isIchor } from '../lib/engines';

export function Ranking({
  describe,
  entries,
  label,
  most,
}: {
  describe: (entry: Entry) => string;
  entries: Entry[];
  label: string;
  most: number;
}) {
  return (
    <ol aria-label={label} className='flex flex-col gap-3.5'>
      {entries.map((entry) => {
        const { engine, score } = entry;

        return (
          <li key={engine.id} title={`${engine.name} ${engine.version}`}>
            <div className='mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4 text-[15px]'>
              <span className={isIchor(engine) ? 'text-glow font-bold' : ''}>
                {engine.name}{' '}
                <span className='text-dim font-normal'>{engine.version}</span>
              </span>
              <span className='text-haze tabular-nums'>{describe(entry)}</span>
            </div>
            <div className='bg-raised h-3 overflow-hidden rounded-[4px]'>
              <div
                className={`animate-pour h-full origin-left rounded-r-[4px] ${isIchor(engine) ? 'bg-glow' : 'bg-dim'}`}
                style={{ width: `${(score / most) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
