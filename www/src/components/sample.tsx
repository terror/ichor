import { codeUrl } from '../lib/links';
import { Code } from './code';
import { Panel } from './panel';

export function Sample({
  output,
  source,
}: {
  output?: string;
  source: string;
}) {
  return (
    <Panel className='text-cream mt-6'>
      <Code className='p-5' source={source} />
      <div className='border-line flex items-end justify-between gap-4 border-t py-2 pr-2 pl-5'>
        <Code
          className='text-haze min-w-0 self-center py-1.5'
          language='output'
          source={output ?? ''}
        />
        <a
          href={codeUrl(`${source}\n`)}
          className='text-haze hover:text-cream hover:bg-raised flex min-h-9 shrink-0 items-center rounded-[6px] px-3 text-[14px] font-semibold no-underline'
        >
          Try it
        </a>
      </div>
    </Panel>
  );
}
