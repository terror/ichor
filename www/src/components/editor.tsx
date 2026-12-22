import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { setDiagnostics } from '@codemirror/lint';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  drawSelection,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import {
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
} from 'react';

import type { Problem, Span } from '../lib/ichor';

export type EditorHandle = {
  jump: (span: Span) => void;
  reveal: (span: Span) => void;
};

const setHighlight = StateEffect.define<Span | null>();

const mark = Decoration.mark({ class: 'cm-node' });

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(setHighlight)) {
        const span = effect.value;

        return span === null || span.start >= span.end
          ? Decoration.none
          : Decoration.set([mark.range(span.start, span.end)]);
      }
    }

    return decorations.map(transaction.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

const theme = EditorView.theme(
  {
    '&': { height: '100%', fontSize: '13px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': { caretColor: 'var(--color-gold)', padding: '14px 0' },
    '.cm-cursor': { borderLeftColor: 'var(--color-gold)' },
    '.cm-gutters': {
      background: 'transparent',
      border: 'none',
      color: '#5c5c5c',
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 14px 0 16px' },
    '.cm-line': { padding: '0 16px 0 0' },
    '.cm-node': { background: '#e8bd5826', borderRadius: '3px' },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
      lineHeight: '1.7',
      overflow: 'auto',
    },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
      { background: '#ffffff26' },
    '&.cm-focused .cm-matchingBracket': {
      background: 'transparent',
      color: 'var(--color-gold)',
    },
    '.cm-tooltip': {
      background: 'var(--color-raised)',
      border: '1px solid var(--color-line-strong)',
      borderRadius: '8px',
      overflow: 'hidden',
    },
  },
  { dark: true }
);

const highlighting = HighlightStyle.define([
  { tag: tags.comment, color: 'var(--color-ink-3)' },
  { tag: tags.keyword, color: 'var(--color-ink-2)' },
  {
    tag: [tags.string, tags.number, tags.regexp, tags.bool, tags.null],
    color: 'var(--color-gold)',
  },
]);

function clamp({ start, end }: Span, length: number): Span {
  return { start: Math.min(start, length), end: Math.min(end, length) };
}

export function Editor({
  highlight,
  initial,
  problems,
  ref,
  onChange,
  onCursor,
  onRun,
}: {
  highlight: Span | null;
  initial: string;
  problems: Problem[];
  ref: Ref<EditorHandle>;
  onChange: (source: string) => void;
  onCursor: (position: number) => void;
  onRun: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);

  const change = useEffectEvent(onChange);
  const move = useEffectEvent(onCursor);
  const run = useEffectEvent(onRun);

  useImperativeHandle(ref, () => ({
    jump(span) {
      const editor = view.current;

      if (editor !== null) {
        const { start } = clamp(span, editor.state.doc.length);
        editor.dispatch({
          effects: EditorView.scrollIntoView(start, { y: 'center' }),
          selection: { anchor: start },
        });
        editor.focus();
      }
    },
    reveal(span) {
      const editor = view.current;

      if (editor !== null) {
        const { start } = clamp(span, editor.state.doc.length);
        editor.dispatch({
          effects: EditorView.scrollIntoView(start, { y: 'center' }),
        });
      }
    },
  }));

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initial,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                run();
                return true;
              },
            },
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          javascript(),
          syntaxHighlighting(highlighting),
          highlightField,
          theme,
          EditorView.contentAttributes.of({
            'aria-label': 'JavaScript source',
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              change(update.state.sliceDoc());
            }

            if (update.selectionSet) {
              move(update.state.selection.main.head);
            }
          }),
        ],
      }),
    });

    view.current = editor;

    return () => {
      view.current = null;
      editor.destroy();
    };
  }, [initial]);

  useEffect(() => {
    const editor = view.current;

    if (editor !== null) {
      const span =
        highlight === null ? null : clamp(highlight, editor.state.doc.length);
      editor.dispatch({ effects: setHighlight.of(span) });
    }
  }, [highlight]);

  useEffect(() => {
    const editor = view.current;

    if (editor !== null) {
      const diagnostics = problems.map((problem) => {
        const { start, end } = clamp(problem, editor.state.doc.length);
        return {
          from: start,
          message: problem.message,
          severity: 'error' as const,
          to: end,
        };
      });

      editor.dispatch(setDiagnostics(editor.state, diagnostics));
    }
  }, [problems]);

  return <div ref={host} className='min-h-0 flex-1' />;
}
