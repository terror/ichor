import { Nav } from '../components/nav';
import { Playground } from '../components/playground';

export function PlaygroundPage({ code }: { code: string | null }) {
  return (
    <div className='flex h-svh min-h-[600px] flex-col'>
      <Nav page='playground/' />
      <Playground code={code} />
    </div>
  );
}
