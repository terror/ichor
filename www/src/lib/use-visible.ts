import { type RefObject, useEffect, useState } from 'react';

export function useVisible(
  ref: RefObject<Element | null>,
  threshold = 0
): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries.at(-1)!.isIntersecting),
      { threshold }
    );

    observer.observe(ref.current!);

    return () => observer.disconnect();
  }, [ref, threshold]);

  return visible;
}
