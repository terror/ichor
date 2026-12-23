import { REPOSITORY, pageUrl } from '../lib/links';

export function Hero() {
  return (
    <header className='mx-auto flex max-w-[1120px] flex-col items-center px-5 pt-16 pb-10 text-center sm:px-6 sm:pt-[104px] sm:pb-[64px]'>
      <h1 className='max-w-[900px] text-[46px] leading-none font-[540] tracking-[-0.055em] text-balance sm:text-[76px]'>
        JavaScript in pure Blood.
      </h1>
      <p className='text-ink-2 mt-[18px] max-w-[560px] text-[16px] leading-[1.6] text-pretty sm:mt-6 sm:text-[18px] sm:leading-[1.65]'>
        Ichor is a JavaScript engine written from scratch, down to the machine
        code. It's running on this page, so go ahead and poke it.
      </p>
      <div className='mt-7 flex w-full flex-col gap-2.5 font-mono text-[14px] sm:mt-9 sm:w-auto sm:flex-row sm:gap-3 sm:text-[13px]'>
        <a
          href={pageUrl('playground/')}
          className='bg-ink flex h-12 items-center justify-center rounded-[10px] px-[18px] font-bold text-black transition-opacity hover:opacity-90 sm:h-auto sm:py-3'
        >
          Open the playground
        </a>
        <a
          href={REPOSITORY}
          className='border-line-strong hover:bg-raised flex h-12 items-center justify-center rounded-[10px] border px-[18px] transition-colors sm:h-auto sm:py-3'
        >
          View source
        </a>
      </div>
    </header>
  );
}
