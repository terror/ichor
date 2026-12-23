import { useState } from 'react';

import { shapePath, shapeTree } from '../lib/shapes';
import { Button } from './button';

const KEYS = ['x', 'y', 'z'];
const NAMES = ['foo', 'bar'];

export function Shapes() {
  const [objects, setObjects] = useState<string[][]>([['x', 'y'], ['x']]);
  const paths = objects.map(shapePath);
  const shared = paths[0] === paths[1];

  const add = (index: number, key: string) =>
    setObjects(objects.with(index, [...objects[index], key]));

  return (
    <div className='grid gap-6 rounded-[14px] p-4 shadow-[0_0_0_1px_#ffffff1a] sm:grid-cols-2 sm:p-6'>
      <div className='flex flex-col gap-5'>
        {NAMES.map((name, index) => (
          <div key={name}>
            <p className='mb-2.5 font-mono text-[14px]'>
              {name} = {'{ '}
              {objects[index].join(', ')}
              {objects[index].length > 0 ? ' }' : '}'}
            </p>
            <div className='flex flex-wrap gap-2'>
              {KEYS.map((key) => (
                <Button
                  key={key}
                  disabled={objects[index].includes(key)}
                  onClick={() => add(index, key)}
                >
                  {name}.{key} = 1
                </Button>
              ))}
            </div>
          </div>
        ))}
        <div>
          <Button onClick={() => setObjects([[], []])}>Start over</Button>
        </div>
      </div>
      <div className='flex flex-col justify-between gap-5'>
        <ul aria-label='Hidden classes' className='font-mono text-[14px]'>
          {shapeTree(objects).map(({ depth, key, path }) => {
            const users = NAMES.filter((_, index) => paths[index] === path);

            return (
              <li
                key={path}
                className='animate-appear flex h-9 items-center gap-3'
                style={{ paddingLeft: depth * 28 }}
              >
                <span
                  className={`rounded-[6px] border px-2.5 py-1 ${users.length > 0 ? 'border-gold text-gold' : 'border-line-strong text-ink-3'}`}
                >
                  {depth === 0 ? key : `+ ${key}`}
                </span>
                <span className='text-ink-2'>{users.join(', ')}</span>
              </li>
            );
          })}
        </ul>
        <p role='status' className='text-ink-2 text-[15px] leading-[1.6]'>
          {shared
            ? 'foo and bar share a hidden class. Code that found x in one finds it in the other without searching.'
            : 'foo and bar have different hidden classes. Code that reads both has to remember two places to look.'}
        </p>
      </div>
    </div>
  );
}
