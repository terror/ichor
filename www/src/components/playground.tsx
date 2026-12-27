import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import {
  type Inspection,
  type Kind,
  createInspect,
  loadModule,
} from '../lib/ichor';
import { WASM } from '../lib/links';
import { describePosition } from '../lib/position';
import { type Row, rowAt, scopeRows, treeRows } from '../lib/rows';
import { type Run, Runner } from '../lib/runner';
import { SAMPLES } from '../lib/samples';
import { Button } from './button';
import { Console } from './console';
import { Editor, type EditorHandle } from './editor';
import { Rows } from './rows';
import { Select } from './select';
import { Tabs } from './tabs';

type View = 'console' | 'tree' | 'scopes';

const KINDS = [
  { label: 'Script', value: 'script' },
  { label: 'Module', value: 'module' },
] as const;

const VIEWS = [
  { label: 'Console', value: 'console' },
  { label: 'Tree', value: 'tree' },
  { label: 'Scopes', value: 'scopes' },
] as const;

const LINKED = 'From the link';

const NOTHING: Inspection = { errors: [], tree: null, scopes: [] };

const EXPANDED: ReadonlySet<string> = new Set();

function describeRun({ elapsed, state }: Run): string {
  switch (state) {
    case 'idle':
      return '';
    case 'running':
      return 'running';
    case 'stopped':
      return 'stopped';
    case 'finished':
      return elapsed < 1000
        ? `${elapsed.toFixed(elapsed < 10 ? 1 : 0)} ms`
        : `${(elapsed / 1000).toFixed(1)} s`;
  }
}

export function Playground({ code }: { code: string | null }) {
  const editor = useRef<EditorHandle>(null);
  const [runner] = useState(() => new Runner());
  const run = useSyncExternalStore(runner.subscribe, runner.snapshot);
  const [module, setModule] = useState<WebAssembly.Module | null>(null);
  const [samples] = useState(() =>
    code === null ? SAMPLES : [{ name: LINKED, source: code }, ...SAMPLES]
  );
  const [sample, setSample] = useState(samples[0]);
  const [started, setStarted] = useState(samples[0].source);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState(samples[0].source);
  const [kind, setKind] = useState<Kind>('script');
  const [view, setView] = useState<View>('console');
  const [collapsed, setCollapsed] = useState(EXPANDED);
  const [cursor, setCursor] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Row | null>(null);

  useEffect(() => {
    loadModule(WASM)
      .then((module) => {
        setModule(module);
        runner.start({ module, source: samples[0].source, kind: 'script' });
      })
      .catch(() => setFailed(true));

    return runner.close;
  }, [runner, samples]);

  const inspect = useMemo(
    () => (module === null ? null : createInspect(module)),
    [module]
  );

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

  const start = (source: string, kind: Kind) => {
    if (module !== null) {
      runner.start({ module, source, kind });
      setStarted(source);
      setView('console');
      setHovered(null);
      setPicked(null);
    }
  };

  const open = (name: string) => {
    const next = samples.find((sample) => sample.name === name)!;

    setSample(next);
    change(next.source);
    setKind('script');
    setCollapsed(EXPANDED);
    setCursor(null);
    start(next.source, 'script');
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
    <main className='mx-auto flex min-h-0 w-full max-w-[1080px] flex-1 flex-col px-5 pt-3 pb-5'>
      <h1 className='sr-only'>Playground</h1>
      <div className='flex flex-wrap items-center gap-2 sm:gap-3'>
        <Button
          look='glow'
          title='Ctrl+Enter or ⌘+Enter'
          disabled={module === null}
          onClick={
            run.state === 'running' ? runner.stop : () => start(source, kind)
          }
          className='min-w-[76px]'
        >
          {run.state === 'running' ? 'Stop' : 'Run'}
        </Button>
        <Select
          label='Example'
          options={samples.map(({ name }) => name)}
          value={sample.name}
          onChange={open}
        />
        <Tabs
          label='Source type'
          options={KINDS}
          value={kind}
          onChange={setKind}
        />
      </div>
      <div className='bg-field border-line mt-5 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_minmax(0,1fr)] overflow-hidden rounded-[10px] border lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]'>
        <section aria-label='Program' className='flex min-h-0 min-w-0 flex-col'>
          <h2 className='border-line text-haze flex h-12 shrink-0 items-center border-b px-5 text-[14px]'>
            Program
          </h2>
          <Editor
            key={sample.name}
            ref={editor}
            initial={sample.source}
            highlight={hovered ?? chosen}
            numbers
            problems={inspection.errors}
            onChange={change}
            onCursor={(position) => {
              setCursor(position);
              setPicked(null);
            }}
            onRun={() => start(source, kind)}
          />
          {inspection.errors.length > 0 && (
            <ul
              aria-label='Syntax errors'
              className='border-line max-h-28 shrink-0 overflow-auto border-t px-5 py-2 font-mono text-[14px]'
            >
              {inspection.errors.map((error, index) => (
                <li key={index}>
                  <button
                    type='button'
                    onClick={() => editor.current?.jump(error)}
                    className='flex gap-3 py-1 text-left'
                  >
                    <span className='text-haze shrink-0'>
                      {describePosition(deferred, error.start)}
                    </span>
                    <span className='text-rose'>{error.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          aria-label='Results'
          className='border-line flex min-h-0 min-w-0 flex-col border-t lg:border-t-0 lg:border-l'
        >
          <div className='border-line flex h-12 shrink-0 items-center justify-between gap-4 border-b pr-5 pl-2'>
            <Tabs label='Output' options={VIEWS} value={view} onChange={show} />
            <span
              role='status'
              className='text-haze text-[14px] whitespace-nowrap'
            >
              {describeRun(run)}
            </span>
          </div>
          {failed ? (
            <p className='text-haze p-5 text-[15px]'>
              The engine did not load. Reload the page to try again.
            </p>
          ) : view === 'console' ? (
            <Console
              run={run}
              source={started}
              onReveal={(span) => editor.current?.jump(span)}
            />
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
        </section>
      </div>
    </main>
  );
}
