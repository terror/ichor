import type { ReactNode } from 'react';

export function Panel({
  children,
  className = '',
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
}) {
  return (
    <div
      className={`bg-field border-line min-w-0 overflow-hidden rounded-[10px] border ${className}`}
    >
      {title !== undefined && (
        <div className='border-line text-haze border-b px-5 py-2.5 text-[14px]'>
          {title}
        </div>
      )}
      {children}
    </div>
  );
}
