import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';

import {
  type Inspect,
  type Inspection,
  type Kind,
  loadInspect,
} from '../lib/ichor';
import { describePosition } from '../lib/position';
import { type Row, rowAt, scopeRows, treeRows } from '../lib/rows';
import { SAMPLE } from '../lib/sample';
import { Choice } from './choice';
import { Editor, type EditorHandle } from './editor';
import { Rows } from './rows';

type View = 'tree' | 'scopes';

const KINDS = [
  { label: 'Script', value: 'script' },
  { label: 'Module', value: 'module' },
] as const;

const VIEWS = [
  { label: 'Tree', value: 'tree' },
  { label: 'Scopes', value: 'scopes' },
] as const;

const NOTHING: Inspection = { errors: [], tree: null, scopes: [] };

const EXPANDED: ReadonlySet<string> = new Set();

export function Playground() {
  const editor = useRef<EditorHandle>(null);
  const [inspect, setInspect] = useState<Inspect | null>(null);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState(SAMPLE);
  const [kind, setKind] = useState<Kind>('script');
  const [view, setView] = useState<View>('tree');
  const [collapsed, setCollapsed] = useState(EXPANDED);
  const [cursor, setCursor] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Row | null>(null);

  useEffect(() => {
    loadInspect(`${import.meta.env.BASE_URL}ichor.wasm`)
      .then((inspect) => setInspect(() => inspect))
      .catch(() => setFailed(true));
  }, []);

  const deferred = useDeferredValue(source);

  const inspection = useMemo(
    () => inspect?.(deferred, kind) ?? NOTHING,
    [inspect, deferred, kind]
  );

  const rows = useMemo(() => {
    if (view === 'scopes') {
      return scopeRows(inspection.scopes, collapsed);
    }

    return inspection.tree === null ? [] : treeRows(inspection.tree, collapsed);
  }, [inspection, view, collapsed]);

  const active = useMemo(() => {
    if (picked !== null) {
      return rows.findIndex((row) => row.path === picked);
    }

    return cursor === null ? -1 : rowAt(rows, cursor);
  }, [rows, picked, cursor]);

  const change = (next: string) => {
    setSource(next);
    setHovered(null);
    setPicked(null);
  };

  const show = (next: View) => {
    setView(next);
    setCollapsed(EXPANDED);
    setHovered(null);
    setPicked(null);
  };

  const pick = (row: Row) => {
    setPicked(row.path);
    editor.current?.reveal(row);
  };

  const toggle = ({ path }: Row) => {
    const next = new Set(collapsed);

    if (!next.delete(path)) {
      next.add(path);
    }

    setCollapsed(next);
  };

  const chosen = picked === null ? null : (rows[active] ?? null);

  return (
    <section
      id='playground'
      className='mx-auto max-w-[1280px] scroll-mt-16 px-3 pb-24 sm:px-6 sm:pb-32'
    >
      <div className='grid overflow-hidden rounded-[10px] shadow-[0_0_0_1px_#ffffff1a] sm:rounded-[14px] md:h-[min(720px,calc(100svh-6rem))] md:grid-cols-2'>
        <div className='flex h-[420px] min-h-0 min-w-0 flex-col md:h-auto'>
          <Choice
            label='Source type'
            options={KINDS}
            value={kind}
            onChange={setKind}
          />
          <Editor
            ref={editor}
            initial={SAMPLE}
            highlight={hovered ?? chosen}
            problems={inspection.errors}
            onChange={change}
            onCursor={(position) => {
              setCursor(position);
              setPicked(null);
            }}
          />
          {inspection.errors.length > 0 && (
            <ul
              aria-label='Syntax errors'
              className='border-line max-h-28 shrink-0 overflow-auto border-t px-4 py-2 font-mono text-[13px]'
            >
              {inspection.errors.map((error, index) => (
                <li key={index}>
                  <button
                    type='button'
                    onClick={() => editor.current?.reveal(error)}
                    className='flex gap-3 py-1 text-left'
                  >
                    <span className='text-ink-3 shrink-0'>
                      {describePosition(deferred, error.start)}
                    </span>
                    <span className='text-fault'>{error.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className='border-line flex h-[420px] min-h-0 min-w-0 flex-col border-t md:h-auto md:border-t-0 md:border-l'>
          <Choice label='Output' options={VIEWS} value={view} onChange={show} />
          {failed ? (
            <p className='text-ink-2 p-4 font-mono text-[13px]'>
              The parser did not load. Reload the page to try again.
            </p>
          ) : (
            <Rows
              key={view}
              active={active}
              label={view === 'tree' ? 'Syntax tree' : 'Scopes'}
              rows={rows}
              onHover={setHovered}
              onPick={pick}
              onToggle={toggle}
            />
          )}
        </div>
      </div>
    </section>
  );
}
