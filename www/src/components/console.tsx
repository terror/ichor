import { memo, useLayoutEffect, useRef } from 'react';

import { textStyle } from '../lib/drawing';
import type { Level, Line, PartKind, Span } from '../lib/ichor';
import { describePosition } from '../lib/position';
import type { Run } from '../lib/runner';

const COLORS: Record<PartKind, string> = {
  plain: '',
  string: 'text-sand',
  number: 'text-sky',
  keyword: 'text-glow',
  symbol: 'text-lilac',
  function: 'text-lilac',
  muted: 'text-dim',
  error: 'text-rose',
};

const LEVELS: Partial<Record<Level, string>> = {
  debug: 'text-haze',
  error: 'bg-rose/8',
  warn: 'bg-sand/8',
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
      className={`flex items-start gap-4 px-5 py-0.5 ${LEVELS[level] ?? ''}`}
    >
      <pre
        className={`min-w-0 flex-1 break-words whitespace-pre-wrap ${textStyle(parts.map(([, text]) => text).join(''))}`}
        style={{ paddingLeft: depth * 16 }}
      >
        {level === 'result' && <span className='text-dim'>← </span>}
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
          className='text-dim hover:text-cream shrink-0'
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
      className='min-h-0 flex-1 overflow-auto py-4 text-[14px] leading-[1.65] outline-none'
    >
      {dropped > 0 && (
        <p className='text-dim px-5 pb-2'>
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
      {state === 'idle' && (
        <p className='text-haze px-5'>Loading the engine.</p>
      )}
      {lines.length === 0 && state === 'finished' && (
        <p className='text-haze px-5'>
          The program finished without printing anything.
        </p>
      )}
    </div>
  );
}
