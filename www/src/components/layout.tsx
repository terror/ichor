import type { ReactNode } from 'react';

import { type Page, REPOSITORY, pageUrl } from '../lib/links';
import { Nav } from './nav';

const LINKS = [
  { name: 'Install', url: `${pageUrl('docs/')}start/install/` },
  { name: 'Changelog', url: pageUrl('changelog/') },
  { name: 'Other engines', url: pageUrl('compare/') },
  { name: 'github.com/terror/ichor', url: REPOSITORY },
];

export function Layout({
  children,
  page,
}: {
  children: ReactNode;
  page: Page;
}) {
  return (
    <>
      <Nav page={page} />
      <main className='mx-auto max-w-[1080px] px-5 pt-12 pb-28'>
        {children}
      </main>
      <div className='mx-auto max-w-[1080px] px-5 pb-12'>
        <footer className='border-line text-haze flex flex-wrap items-center gap-x-8 border-t pt-6 text-[15px]'>
          {LINKS.map(({ name, url }) => (
            <a key={name} href={url} className='hover:text-cream py-3'>
              {name}
            </a>
          ))}
        </footer>
      </div>
    </>
  );
}
