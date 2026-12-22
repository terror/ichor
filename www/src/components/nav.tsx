import { Drop } from './drop';

export function Nav() {
  return (
    <nav className='sticky top-0 z-20 bg-black/85 backdrop-blur-md'>
      <div className='mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-6 px-6'>
        <a href='#top' className='flex items-center gap-2'>
          <Drop size={18} />
          <span className='font-mono text-[15px] font-bold'>ichor</span>
        </a>
        <a
          href='https://github.com/terror/ichor'
          className='text-ink-2 hover:text-ink flex items-center gap-2 font-mono text-[13px] transition-colors'
        >
          GitHub <span className='text-ink-3'>↗</span>
        </a>
      </div>
    </nav>
  );
}
