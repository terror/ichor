import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { Row } from '../lib/rows';

const ROW_HEIGHT = 26;
const PADDING = 10;
const OVERSCAN = 12;
const MAX_INDENT = 24;

export function Rows({
  active,
  label,
  rows,
  onHover,
  onPick,
  onToggle,
}: {
  active: number;
  label: string;
  rows: Row[];
  onHover: (row: Row | null) => void;
  onPick: (row: Row) => void;
  onToggle: (row: Row) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const [height, setHeight] = useState(720);

  useEffect(() => {
    const element = scroller.current!;

    const observer = new ResizeObserver(() => {
      setHeight(element.clientHeight);
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const element = scroller.current!;
    const start = PADDING + active * ROW_HEIGHT;
    const end = start + ROW_HEIGHT;

    if (active < 0) {
      return;
    }

    if (start < element.scrollTop) {
      element.scrollTop = start - PADDING;
    } else if (end > element.scrollTop + element.clientHeight) {
      element.scrollTop = end + PADDING - element.clientHeight;
    }
  }, [active]);

  const first = Math.max(0, Math.floor(top / ROW_HEIGHT) - OVERSCAN);
  const last = Math.ceil((top + height) / ROW_HEIGHT) + OVERSCAN;

  const press = (event: KeyboardEvent) => {
    const row = rows[active];

    const step = (index: number) => {
      event.preventDefault();

      if (rows[index] !== undefined) {
        onPick(rows[index]);
      }
    };

    switch (event.key) {
      case 'ArrowDown':
        return step(active + 1);
      case 'ArrowUp':
        return step(active - 1);
      case 'Home':
        return step(0);
      case 'End':
        return step(rows.length - 1);
      case 'ArrowLeft':
        return row?.open === true && onToggle(row);
      case 'ArrowRight':
        return row?.open === false && onToggle(row);
    }
  };

  return (
    <div
      ref={scroller}
      role='tree'
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={active < 0 ? undefined : `row-${active}`}
      onKeyDown={press}
      onPointerLeave={() => onHover(null)}
      onScroll={(event) => setTop(event.currentTarget.scrollTop)}
      className='min-h-0 flex-1 overflow-auto font-mono text-[13px] outline-none'
    >
      <div
        role='presentation'
        className='relative min-w-max'
        style={{ height: rows.length * ROW_HEIGHT + PADDING * 2 }}
      >
        {rows.slice(first, last).map((row, position) => {
          const index = first + position;

          return (
            <div
              key={row.path}
              id={`row-${index}`}
              role='treeitem'
              aria-expanded={row.open ?? undefined}
              aria-level={row.depth + 1}
              aria-selected={index === active}
              onClick={() => onPick(row)}
              onPointerEnter={() => onHover(row)}
              className='hover:bg-raised aria-selected:bg-raised absolute right-0 left-0 flex cursor-default items-center gap-2 pr-4 whitespace-pre'
              style={{
                height: ROW_HEIGHT,
                paddingLeft: 12 + Math.min(row.depth, MAX_INDENT) * 16,
                top: PADDING + index * ROW_HEIGHT,
              }}
            >
              <span
                aria-hidden='true'
                onClick={(event) => {
                  event.stopPropagation();

                  if (row.open !== null) {
                    onToggle(row);
                  }
                }}
                className={`text-ink-3 flex size-4 shrink-0 items-center justify-center transition-transform ${row.open === true ? 'rotate-90' : ''}`}
              >
                {row.open === null ? '' : '›'}
              </span>
              {row.field !== '' && (
                <span className='text-ink-3'>{row.field}</span>
              )}
              <span>{row.label}</span>
              {row.detail !== '' && (
                <span className='text-gold max-w-[28ch] truncate'>
                  {row.detail}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
