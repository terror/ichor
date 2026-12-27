import { useRef, useState } from 'react';

import { EXAMPLES } from '../lib/examples';
import { codeUrl } from '../lib/links';
import { useProgram } from '../lib/use-program';
import { useVisible } from '../lib/use-visible';
import { Button } from './button';
import { Console } from './console';
import { Editor, type EditorHandle } from './editor';
import { Panel } from './panel';
import { Tabs } from './tabs';

const OPTIONS = EXAMPLES.map(({ name }) => ({ label: name, value: name }));

export function Examples({ module }: { module: WebAssembly.Module | null }) {
  const editor = useRef<EditorHandle>(null);
  const section = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(EXAMPLES[0].name);
  const [source, setSource] = useState(EXAMPLES[0].source);

  const { problems, restart, run } = useProgram({
    active: useVisible(section, 0.3),
    module,
    source,
  });

  const open = (name: string) => {
    setName(name);
    setSource(EXAMPLES.find((example) => example.name === name)!.source);
  };

  return (
    <div ref={section}>
      <Tabs label='Example' options={OPTIONS} value={name} onChange={open} />
      <div className='mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
        <Panel title='Edit this program'>
          <div className='flex h-[380px] flex-col lg:h-[480px]'>
            <Editor
              key={name}
              ref={editor}
              problems={problems}
              source={source}
              onChange={setSource}
              onRun={restart}
            />
          </div>
        </Panel>
        <Panel title='Output'>
          <div className='flex h-[380px] flex-col lg:h-[480px]'>
            <Console
              run={run}
              source={source}
              onReveal={(span) => editor.current?.jump(span)}
            />
          </div>
        </Panel>
      </div>
      <div className='mt-4 flex flex-wrap gap-3'>
        <Button disabled={module === null} onClick={restart}>
          Run again
        </Button>
        <a href={codeUrl(source)} className='button button-plain'>
          Open in the playground
        </a>
      </div>
    </div>
  );
}
