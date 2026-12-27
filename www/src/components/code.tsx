import { textStyle } from '../lib/drawing';
import { highlight } from '../lib/highlight';

export function Code({
  className = '',
  language = 'js',
  source,
}: {
  className?: string;
  language?: string;
  source: string;
}) {
  return (
    <pre className={`overflow-x-auto text-[15px] leading-[1.65] ${className}`}>
      <code className={`block ${textStyle(source)}`}>
        {language === 'js'
          ? highlight(source).map(({ style, text }, index) => (
              <span key={index} className={style}>
                {text}
              </span>
            ))
          : source}
      </code>
    </pre>
  );
}
