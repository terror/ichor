import { Layout } from '../components/layout';
import { PageHeader } from '../components/section';
import { RELEASES } from '../lib/changelog';

export function ChangelogPage() {
  return (
    <Layout page='changelog/'>
      <PageHeader title='Changelog' text='What changed in each release.' />
      <div className='mt-12 max-w-[720px] space-y-16'>
        {RELEASES.map(({ body, name }) => (
          <section key={name}>
            <h2
              className='heading text-[26px]'
              dangerouslySetInnerHTML={{ __html: name }}
            />
            <div className='prose' dangerouslySetInnerHTML={{ __html: body }} />
          </section>
        ))}
      </div>
    </Layout>
  );
}
