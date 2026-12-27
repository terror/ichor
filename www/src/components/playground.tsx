import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { type Draft, pack, save, saved, settle } from '../lib/draft';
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
import { Menu } from './menu';
import { Rows } from './rows';
import { Tabs } from './tabs';
import { Workspace } from './workspace';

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

const NOTHING: Inspection = { errors: [], tree: null, scopes: [] };

const EXPANDED: ReadonlySet<string> = new Set();

function describeRun({ elapsed, state }: Run): string {
  switch (state) {
    case 'idle':
      return '';
    case 'running':
      return 'Running';
    case 'stopped':
      return 'Stopped';
    case 'finished':
      return elapsed < 1000
        ? `Finished in ${elapsed.toFixed(elapsed < 10 ? 1 : 0)} ms`
        : `Finished in ${(elapsed / 1000).toFixed(1)} s`;
  }
}

export function Playground({
  link,
  problem,
}: {
  link: Draft | null;
  problem: string;
}) {
  const editor = useRef<EditorHandle>(null);
  const [runner] = useState(() => new Runner());
  const run = useSyncExternalStore(runner.subscribe, runner.snapshot);
  const [module, setModule] = useState<WebAssembly.Module | null>(null);
  const [first] = useState<Draft>(
    () => link ?? saved() ?? { kind: 'script', source: SAMPLES[0].source }
  );
  const [started, setStarted] = useState(first.source);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState(problem);
  const [source, setSource] = useState(first.source);
  const [kind, setKind] = useState(first.kind);
  const [view, setView] = useState<View>('console');
  const [collapsed, setCollapsed] = useState(EXPANDED);
  const [cursor, setCursor] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Row | null>(null);

  useEffect(() => {
    loadModule(WASM)
      .then((module) => {
        const kind = settle(createInspect(module), first);

        setModule(module);
        setKind(kind);
        runner.start({ module, source: first.source, kind });
      })
      .catch(() => setFailed(true));

    return runner.close;
  }, [runner, first]);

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

  const change = (source: string) => {
    const next = inspect === null ? kind : settle(inspect, { kind, source });

    setSource(source);
    setKind(next);
    setHovered(null);
    setPicked(null);
    setNotice('');
    save({ kind: next, source });

    if (location.hash !== '') {
      history.replaceState(null, '', location.pathname);
    }
  };

  const choose = (kind: Kind) => {
    setKind(kind);
    save({ kind, source });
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
    const { source } = SAMPLES.find((sample) => sample.name === name)!;

    editor.current?.replace(source);

    const next =
      inspect === null ? 'script' : settle(inspect, { kind: 'script', source });

    setKind(next);
    save({ kind: next, source });
    setCollapsed(EXPANDED);
    setCursor(null);
    start(source, next);
  };

  const share = async () => {
    history.replaceState(null, '', await pack({ kind, source }));

    try {
      await navigator.clipboard.writeText(location.href);
      setNotice('Link copied.');
    } catch {
      setNotice('The link is in the address bar.');
    }
  };

  const show = (next: View) => {
    setView(next);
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
    <main
      className='mx-auto flex min-h-0 w-full max-w-[1080px] flex-1 flex-col px-5 pt-3 pb-5'
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' &&
          (event.metaKey || event.ctrlKey) &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          start(source, kind);
        }
      }}
    >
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
        <Button onClick={share}>Share</Button>
        <Menu items={SAMPLES} label='Examples' onSelect={open} />
        <p role='status' className='text-haze text-[15px]'>
          {notice}
        </p>
      </div>
      <Workspace
        program={
          <section
            aria-label='Program'
            className='flex h-full min-h-0 min-w-0 flex-col'
          >
            <div className='border-line text-haze flex h-12 shrink-0 items-center justify-between gap-4 border-b pr-2 pl-5 text-[14px]'>
              <h2>Program</h2>
              <Tabs
                label='Source type'
                options={KINDS}
                value={kind}
                onChange={choose}
              />
            </div>
            <Editor
              ref={editor}
              highlight={hovered ?? chosen}
              numbers
              problems={inspection.errors}
              source={source}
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
        }
        results={
          <section
            aria-label='Results'
            className='flex h-full min-h-0 min-w-0 flex-col'
          >
            <div className='border-line flex h-12 shrink-0 items-center justify-between gap-4 border-b pr-5 pl-2'>
              <Tabs
                label='Output'
                options={VIEWS}
                value={view}
                onChange={show}
              />
              <span
                role='status'
                className='text-haze truncate text-[14px] whitespace-nowrap'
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
        }
      />
    </main>
  );
}
