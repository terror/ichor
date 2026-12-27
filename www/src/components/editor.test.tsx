import { undo } from '@codemirror/commands';
import { EditorView } from '@codemirror/view';
import { expect, test } from 'bun:test';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';

import { Editor, type EditorHandle } from './editor';

test('replacing the program can be undone', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const ref = createRef<EditorHandle>();
  const sources: string[] = [];

  await act(async () =>
    root.render(
      <Editor
        ref={ref}
        problems={[]}
        source='foo'
        onChange={(source) => sources.push(source)}
      />
    )
  );

  ref.current!.replace('bar');
  undo(EditorView.findFromDOM(host)!);

  expect(sources).toEqual(['bar', 'foo']);

  await act(async () => root.unmount());
});
