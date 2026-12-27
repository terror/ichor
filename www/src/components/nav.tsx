import { type Page, REPOSITORY, pageUrl } from '../lib/links';
import { Drop } from './drop';

const LINKS: { name: string; page: Page }[] = [
  { name: 'Playground', page: 'playground/' },
  { name: 'Documentation', page: 'docs/' },
  { name: 'Changelog', page: 'changelog/' },
];

export function Nav({ page }: { page: Page }) {
  return (
    <nav className='mx-auto flex h-16 w-full max-w-[1080px] shrink-0 items-center justify-between gap-4 px-5'>
      <a
        href={pageUrl('')}
        aria-label='ichor home'
        className='-ml-1 flex min-h-11 items-center'
      >
        <Drop size={30} />
      </a>
      <div className='text-haze -mr-2 flex items-center gap-1 text-[14px] sm:gap-3 sm:text-[15px]'>
        {LINKS.map((link) => (
          <a
            key={link.page}
            href={pageUrl(link.page)}
            aria-current={link.page === page ? 'page' : undefined}
            className={`hover:text-cream aria-[current]:text-cream flex min-h-11 items-center px-2 ${link.page === 'changelog/' ? 'max-sm:hidden' : ''}`}
          >
            {link.name}
          </a>
        ))}
        <a
          href={REPOSITORY}
          className='hover:text-cream flex min-h-11 items-center px-2'
        >
          GitHub
        </a>
      </div>
    </nav>
  );
}
