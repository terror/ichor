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
    <section id={id} aria-labelledby={`${id}-title`} className='scroll-mt-8'>
      <h2 id={`${id}-title`} className='heading text-[clamp(26px,3vw,32px)]'>
        {title}
      </h2>
      <p className='text-haze mt-3 max-w-[62ch] text-[17px] leading-[1.6] text-pretty'>
        {text}
      </p>
      <div className='mt-8'>{children}</div>
    </section>
  );
}

export function PageHeader({ text, title }: { text: string; title: string }) {
  return (
    <header>
      <h1 className='heading text-[clamp(32px,4vw,44px)]'>{title}</h1>
      <p className='text-haze mt-5 max-w-[56ch] text-[18px] leading-[1.6] text-pretty'>
        {text}
      </p>
    </header>
  );
}
