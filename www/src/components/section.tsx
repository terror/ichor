import type { ReactNode } from 'react';

export function Section({
  children,
  id,
  text,
  title,
}: {
  children: ReactNode;
  id: string;
  text: ReactNode;
  title: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className='mx-auto max-w-[1120px] scroll-mt-16 px-5 pb-20 sm:px-6 sm:pb-28'
    >
      <h2
        id={`${id}-title`}
        className='text-[30px] leading-[1.1] font-[540] tracking-[-0.04em] text-balance sm:text-[40px]'
      >
        {title}
      </h2>
      <p className='text-ink-2 mt-3 mb-7 max-w-[620px] text-[16px] leading-[1.65] text-pretty'>
        {text}
      </p>
      {children}
    </section>
  );
}

export function Panel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[14px] p-4 shadow-[0_0_0_1px_#ffffff1a] sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({ text, title }: { text: string; title: string }) {
  return (
    <header className='mx-auto max-w-[1120px] px-5 pt-12 pb-12 sm:px-6 sm:pt-20 sm:pb-16'>
      <h1 className='text-[40px] leading-none font-[540] tracking-[-0.05em] sm:text-[60px]'>
        {title}
      </h1>
      <p className='text-ink-2 mt-4 max-w-[620px] text-[16px] leading-[1.65] text-pretty sm:text-[18px]'>
        {text}
      </p>
    </header>
  );
}
