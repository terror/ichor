import { Nav } from '../components/nav';
import { Playground } from '../components/playground';
import type { Draft } from '../lib/draft';

export function PlaygroundPage({
  link = null,
  problem = '',
}: {
  link?: Draft | null;
  problem?: string;
}) {
  return (
    <div className='flex h-svh min-h-[600px] flex-col'>
      <Nav page='playground/' />
      <Playground link={link} problem={problem} />
    </div>
  );
}
