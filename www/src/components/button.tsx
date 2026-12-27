import type { ComponentProps } from 'react';

const LOOKS = {
  glow: 'button-glow',
  plain: 'button-plain',
};

export function Button({
  className = '',
  look = 'plain',
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof LOOKS }) {
  return (
    <button
      type='button'
      {...props}
      className={`button ${LOOKS[look]} ${className}`}
    />
  );
}
