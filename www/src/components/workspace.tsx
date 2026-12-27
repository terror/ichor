import type { ReactNode } from 'react';
import {
  Group,
  Panel,
  Separator,
  useDefaultLayout,
} from 'react-resizable-panels';

import { useWide } from '../lib/wide';

export function Workspace({
  program,
  results,
}: {
  program: ReactNode;
  results: ReactNode;
}) {
  const layout = useDefaultLayout({ id: 'ichor-playground-layout' });

  return (
    <Group
      className='bg-field border-line mt-5 min-h-0 flex-1 rounded-[10px] border'
      orientation={useWide() ? 'horizontal' : 'vertical'}
      {...layout}
    >
      <Panel id='program' defaultSize='50%' minSize='20%'>
        {program}
      </Panel>
      <Separator aria-label='Resize program' className='divider' />
      <Panel id='results' minSize='20%'>
        {results}
      </Panel>
    </Group>
  );
}
