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
    '&': {
      backgroundColor: 'transparent',
      color: 'var(--color-cream)',
      fontSize: '15px',
      height: '100%',
    },
    '&.cm-focused': { outline: 'none' },
    '&.cm-focused .cm-matchingBracket': {
      backgroundColor: '#8fd6a833',
      borderRadius: '3px',
    },
    '&.cm-focused .cm-nonmatchingBracket': {
      backgroundColor: '#ec9a9233',
      borderRadius: '3px',
    },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
      { backgroundColor: 'var(--color-selected)' },
    '.cm-content': { caretColor: 'var(--color-glow)', padding: '0 20px' },
    '.cm-cursor': {
      borderLeft: '2px solid var(--color-glow)',
      marginLeft: '-1px',
    },
    '.cm-diagnostic': { padding: '0' },
    '.cm-diagnostic-error': { borderLeft: 'none' },
    '.cm-gutters': {
      backgroundColor: 'var(--color-field)',
      border: 'none',
      color: 'var(--color-dim)',
    },
    '.cm-gutters ~ .cm-content': { paddingLeft: '4px' },
    '.cm-line': { padding: '0' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 12px 0 20px' },
    '.cm-lintRange-error': {
      backgroundImage: 'none',
      textDecoration: 'underline wavy var(--color-rose) 1px',
      textDecorationSkipInk: 'none',
      textUnderlineOffset: '4px',
    },
    '.cm-node': { backgroundColor: '#8fd6a82e', borderRadius: '3px' },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
      fontVariationSettings: 'var(--font-mono--font-variation-settings)',
      lineHeight: '1.65',
      overflow: 'auto',
      padding: '20px 0',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--color-raised)',
      border: '1px solid var(--color-edge)',
      borderRadius: '8px',
      boxShadow: '0 8px 24px #00000066',
      color: 'var(--color-cream)',
      fontSize: '14px',
      lineHeight: '1.5',
      maxWidth: 'min(420px, calc(100vw - 32px))',
      padding: '8px 12px',
    },
    '.cm-tooltip-lint': { margin: '0' },
  },
  { dark: true }
);

const highlighting = HighlightStyle.define([
  { tag: tags.comment, color: 'var(--color-dim)' },
  { tag: tags.keyword, color: 'var(--color-glow)' },
  { tag: [tags.string, tags.regexp], color: 'var(--color-sand)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--color-sky)' },
  {
    tag: [
      tags.function(tags.variableName),
      tags.function(tags.propertyName),
      tags.className,
    ],
    color: 'var(--color-lilac)',
  },
]);

function clamp({ start, end }: Span, length: number): Span {
  return { start: Math.min(start, length), end: Math.min(end, length) };
}

export function Editor({
  highlight = null,
  initial,
  numbers = false,
  problems,
  ref,
  onChange,
  onCursor,
  onRun,
}: {
  highlight?: Span | null;
  initial: string;
  numbers?: boolean;
  problems: Problem[];
  ref: Ref<EditorHandle>;
  onChange: (source: string) => void;
  onCursor?: (position: number) => void;
  onRun?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);

  const change = useEffectEvent(onChange);
  const move = useEffectEvent((position: number) => onCursor?.(position));
  const run = useEffectEvent(() => onRun?.());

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
          numbers ? lineNumbers() : [],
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
  }, [initial, numbers]);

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
