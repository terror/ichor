import type { ReactNode } from 'react';

import { type Page, REPOSITORY } from '../lib/links';
import { Nav } from './nav';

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
      <main>{children}</main>
      <footer className='border-line border-t'>
        <div className='text-ink-3 mx-auto flex max-w-[1120px] flex-wrap justify-between gap-x-6 gap-y-2 px-5 py-8 font-mono text-[13px] sm:px-6'>
          <p>
            This site and the engine on it are{' '}
            <a
              href={REPOSITORY}
              className='text-ink-2 hover:text-ink transition-colors'
            >
              open source
            </a>
            .
          </p>
          <p>CC0 1.0</p>
        </div>
      </footer>
    </>
  );
}
