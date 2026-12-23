import { type ReactNode, useMemo, useState } from 'react';

import { type Span, type SyntaxNode, createInspect } from '../lib/ichor';
import { childrenOf, rowAt, treeRows } from '../lib/rows';

type Chosen = Span & { label: string };

const NONE: ReadonlySet<string> = new Set();

function Box({
  chosen,
  node,
  source,
  onChoose,
}: {
  chosen: Chosen | null;
  node: SyntaxNode;
  source: string;
  onChoose: (chosen: Chosen) => void;
}) {
  const parts: ReactNode[] = [];
  const children = childrenOf(node).sort((a, b) => a.node.start - b.node.start);

  let at = node.start;

  for (const child of children) {
    if (child.node.start >= at) {
      parts.push(source.slice(at, child.node.start));
      parts.push(
        <Box
          key={child.field}
          chosen={chosen}
          node={child.node}
          source={source}
          onChoose={onChoose}
        />
      );
      at = child.node.end;
    }
  }

  parts.push(source.slice(at, node.end));

  const active =
    chosen !== null &&
    chosen.label === node.type &&
    chosen.start === node.start &&
    chosen.end === node.end;

  return (
    <span
      onPointerOver={(event) => {
        event.stopPropagation();
        onChoose({ start: node.start, end: node.end, label: node.type });
      }}
      className={`mx-[2px] inline-block rounded-[6px] border px-[5px] py-[3px] transition-colors ${active ? 'border-gold bg-gold/15 text-gold' : 'border-line-strong'}`}
    >
      {parts}
    </span>
  );
}

export function Anatomy({ module }: { module: WebAssembly.Module | null }) {
  const [source, setSource] = useState('total = price * (1 + tax)');
  const [chosen, setChosen] = useState<Chosen | null>(null);

  const inspect = useMemo(
    () => (module === null ? null : createInspect(module)),
    [module]
  );

  const inspection = useMemo(
    () => inspect?.(source, 'script') ?? null,
    [inspect, source]
  );

  const tree = inspection?.tree ?? null;
  const problem = inspection?.errors[0];

  const choose = (position: number) => {
    if (tree !== null) {
      const rows = treeRows(tree, NONE);
      setChosen(rows[rowAt(rows, position)] ?? null);
    }
  };

  return (
    <div className='rounded-[14px] p-4 shadow-[0_0_0_1px_#ffffff1a] sm:p-6'>
      <input
        aria-label='JavaScript to take apart'
        value={source}
        maxLength={80}
        spellCheck={false}
        autoCapitalize='off'
        autoComplete='off'
        onChange={(event) => {
          setSource(event.target.value);
          setChosen(null);
        }}
        onSelect={({ currentTarget }) =>
          choose(currentTarget.selectionStart ?? 0)
        }
        className='bg-raised h-11 w-full rounded-[8px] px-3.5 font-mono text-[16px] sm:text-[14px]'
      />
      <div className='mt-5 flex min-h-32 items-center overflow-x-auto font-mono text-[14px] whitespace-pre sm:text-[15px]'>
        {problem !== undefined ? (
          <p className='text-fault whitespace-normal'>{problem.message}</p>
        ) : (
          tree !== null && (
            <Box
              chosen={chosen}
              node={tree}
              source={source}
              onChoose={setChosen}
            />
          )
        )}
      </div>
      <p role='status' className='text-ink-3 mt-4 font-mono text-[13px]'>
        {chosen === null ? (
          'Point at a box, or move the cursor in the text.'
        ) : (
          <>
            <span className='text-gold'>{chosen.label}</span>, characters{' '}
            {chosen.start} to {chosen.end}
          </>
        )}
      </p>
    </div>
  );
}
