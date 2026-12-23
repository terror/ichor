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
import { Choice } from './choice';
import { Console } from './console';
import { Editor, type EditorHandle } from './editor';
import { Rows } from './rows';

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
          >
            <div className='flex items-center gap-2'>
              <select
                aria-label='Example'
                value={sample.name}
                onChange={(event) => open(event.target.value)}
                className='text-ink-3 hover:text-ink h-7 max-w-[13ch] cursor-pointer bg-transparent transition-colors'
              >
                {samples.map(({ name }) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <button
                type='button'
                title='Ctrl+Enter or ⌘+Enter'
                disabled={module === null}
                onClick={
                  run.state === 'running'
                    ? runner.stop
                    : () => start(source, kind)
                }
                className='bg-ink h-7 w-14 rounded-[6px] font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-40'
              >
                {run.state === 'running' ? 'Stop' : 'Run'}
              </button>
            </div>
          </Choice>
          <Editor
            key={sample.name}
            ref={editor}
            initial={sample.source}
            highlight={hovered ?? chosen}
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
              className='border-line max-h-28 shrink-0 overflow-auto border-t px-4 py-2 font-mono text-[13px]'
            >
              {inspection.errors.map((error, index) => (
                <li key={index}>
                  <button
                    type='button'
                    onClick={() => editor.current?.jump(error)}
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
          <Choice label='Output' options={VIEWS} value={view} onChange={show}>
            <span role='status' className='text-ink-3 pr-2'>
              {describeRun(run)}
            </span>
          </Choice>
          {failed ? (
            <p className='text-ink-2 p-4 font-mono text-[13px]'>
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
        </div>
      </div>
    </section>
  );
}
