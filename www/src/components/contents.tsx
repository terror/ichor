import type { Docs } from '../lib/docs';
import { url } from '../lib/route';
import { PageHeader } from './section';

export function Contents({ docs }: { docs: Docs }) {
  return (
    <>
      <PageHeader text={docs.detail} title={docs.title} />
      <div className='mt-12 grid gap-x-16 gap-y-14 md:grid-cols-2'>
        {docs.sections.map(({ name, pages }) => (
          <section key={name}>
            <h2 className='text-dim text-[15px] font-semibold'>{name}</h2>
            <ul className='mt-3'>
              {pages.map(({ detail, slug, title }) => (
                <li key={slug}>
                  <a href={url(slug)} className='group block py-3'>
                    <span className='block text-[18px] font-semibold underline-offset-4 group-hover:underline'>
                      {title}
                    </span>
                    <span className='text-haze mt-1 block text-[16px] leading-[1.5]'>
                      {detail}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
