import type { ComponentProps } from 'react';

const LOOKS = {
  solid: 'bg-ink text-black font-bold hover:opacity-90',
  outline: 'border-line-strong hover:bg-raised border',
};

export function Button({
  look = 'outline',
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof LOOKS }) {
  return (
    <button
      type='button'
      {...props}
      className={`${LOOKS[look]} h-9 rounded-[8px] px-3.5 font-mono text-[13px] transition disabled:opacity-40`}
    />
  );
}
