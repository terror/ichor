import { type Page, REPOSITORY, pageUrl } from '../lib/links';
import { Drop } from './drop';

const LINKS: { name: string; page: Page }[] = [
  { name: 'Playground', page: 'playground/' },
  { name: 'Compare', page: 'compare/' },
  { name: 'Documentation', page: 'docs/' },
];

const LINK = 'text-ink-2 hover:text-ink transition-colors';

export function Nav({ page }: { page: Page }) {
  return (
    <nav className='sticky top-0 z-20 bg-black/85 backdrop-blur-md'>
      <div className='mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6'>
        <a href={pageUrl('')} className='flex items-center gap-2'>
          <Drop size={18} />
          <span className='font-mono text-[15px] font-bold max-[359px]:sr-only'>
            ichor
          </span>
        </a>
        <div className='flex items-center gap-2.5 font-mono text-[12px] sm:gap-6 sm:text-[13px]'>
          {LINKS.map((link) => (
            <a
              key={link.page}
              href={pageUrl(link.page)}
              aria-current={link.page === page ? 'page' : undefined}
              className={`${LINK} aria-[current=page]:text-ink`}
            >
              {link.name}
            </a>
          ))}
          <a href={REPOSITORY} className={`${LINK} max-[419px]:hidden`}>
            GitHub <span className='text-ink-3 hidden sm:inline'>↗</span>
          </a>
        </div>
      </div>
    </nav>
  );
}
