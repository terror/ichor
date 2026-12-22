import { memo, useLayoutEffect, useRef } from 'react';

import type { Level, Line, PartKind, Span } from '../lib/ichor';
import { describePosition } from '../lib/position';
import type { Run } from '../lib/runner';

const COLORS: Record<PartKind, string> = {
  plain: '',
  string: 'text-gold',
  number: 'text-gold',
  keyword: 'text-ink-2',
  symbol: 'text-ink-2',
  function: 'text-soft',
  muted: 'text-ink-3',
  error: 'text-fault',
};

const LEVELS: Partial<Record<Level, string>> = {
  debug: 'text-ink-2',
  error: 'bg-fault/8',
  warn: 'bg-gold/8',
};

const Entry = memo(function Entry({
  line,
  source,
  onReveal,
}: {
  line: Line;
  source: string;
  onReveal: (span: Span) => void;
}) {
  const { depth, level, parts, position } = line;

  return (
    <div
      className={`group border-line flex items-start gap-4 border-b px-4 py-1.5 ${LEVELS[level] ?? ''}`}
    >
      <pre
        className='min-w-0 flex-1 font-mono break-words whitespace-pre-wrap'
        style={{ paddingLeft: depth * 16 }}
      >
        {level === 'result' && <span className='text-ink-3'>← </span>}
        {parts.map(([kind, text], index) => (
          <span key={index} className={COLORS[kind]}>
            {text}
          </span>
        ))}
      </pre>
      {position >= 0 && (
        <button
          type='button'
          onClick={() => onReveal({ start: position, end: position })}
          className='text-ink-3 hover:text-ink shrink-0 transition-colors'
        >
          {describePosition(source, position)}
        </button>
      )}
    </div>
  );
});

export function Console({
  run,
  source,
  onReveal,
}: {
  run: Run;
  source: string;
  onReveal: (span: Span) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const { dropped, lines, state } = run;

  useLayoutEffect(() => {
    const element = scroller.current!;

    if (following.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [lines]);

  return (
    <div
      ref={scroller}
      role='log'
      tabIndex={0}
      aria-label='Console'
      onScroll={({ currentTarget }) => {
        const { clientHeight, scrollHeight, scrollTop } = currentTarget;
        following.current = scrollHeight - clientHeight - scrollTop < 24;
      }}
      className='min-h-0 flex-1 overflow-auto text-[13px] leading-[1.6] outline-none'
    >
      {dropped > 0 && (
        <p className='border-line text-ink-3 border-b px-4 py-1.5 font-mono'>
          {dropped.toLocaleString()} earlier lines are not shown.
        </p>
      )}
      {lines.map((line, index) => (
        <Entry
          key={dropped + index}
          line={line}
          source={source}
          onReveal={onReveal}
        />
      ))}
      {lines.length === 0 && state === 'finished' && (
        <p className='text-ink-3 px-4 py-3 font-mono'>
          The program finished without printing anything.
        </p>
      )}
    </div>
  );
}
