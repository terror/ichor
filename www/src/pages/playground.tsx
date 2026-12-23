import { Layout } from '../components/layout';
import { Playground } from '../components/playground';

export function PlaygroundPage({ code }: { code: string | null }) {
  return (
    <Layout page='playground/'>
      <h1 className='sr-only'>Playground</h1>
      <div className='pt-3 sm:pt-6'>
        <Playground code={code} />
      </div>
    </Layout>
  );
}
