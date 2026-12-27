import type { ReactNode } from 'react';

import { Commands } from '../components/commands';
import { Definitions } from '../components/definitions';
import { Install } from '../components/install';
import { Layout } from '../components/layout';
import { PageHeader, Section } from '../components/section';

const CONTENTS = [
  { id: 'install', name: 'Install' },
  { id: 'commands', name: 'Commands' },
  { id: 'results', name: 'Errors and exit codes' },
  { id: 'globals', name: 'What programs can use' },
  { id: 'modules', name: 'Modules' },
  { id: 'zone', name: 'Time zone' },
  { id: 'development', name: 'Work on Ichor' },
];

function Code({ children }: { children: ReactNode }) {
  return (
    <code className='bg-raised text-cream rounded-[6px] px-[0.35em] py-[0.1em] font-mono text-[0.9em]'>
      {children}
    </code>
  );
}

export function DocsPage() {
  return (
    <Layout page='docs/'>
      <div className='grid grid-cols-[minmax(0,1fr)] gap-x-20 md:grid-cols-[180px_minmax(0,720px)]'>
        <nav
          aria-label='Contents'
          className='sticky top-8 hidden self-start md:block'
        >
          <ul>
            {CONTENTS.map(({ id, name }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className='text-haze hover:text-cream flex min-h-9 items-center text-[16px]'
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <PageHeader
            title='Documentation'
            text='How to build Ichor, run programs with it and work on it.'
          />
          <div className='mt-14 space-y-16'>
            <Section
              id='install'
              title='Install'
              text='Ichor is one binary that needs nothing beside it to run.'
            >
              <Install />
            </Section>
            <Section
              id='commands'
              title='Commands'
              text='Every command takes one file.'
            >
              <Definitions
                label='Commands'
                look='code'
                items={[
                  [
                    'ichor run foo.js',
                    'Runs a script until nothing is left to do.',
                  ],
                  [
                    'ichor run --module foo.js',
                    <>
                      Runs a module, so <Code>import</Code>, <Code>export</Code>{' '}
                      and top-level <Code>await</Code> work. The file extension
                      doesn&apos;t matter.
                    </>,
                  ],
                  [
                    'ichor parse foo.js',
                    <>
                      Prints the syntax tree as ESTree JSON. It takes{' '}
                      <Code>--module</Code> too.
                    </>,
                  ],
                ]}
              />
            </Section>
            <Section
              id='results'
              title='Errors and exit codes'
              text='Errors go to standard error, along with console.error and console.warn.'
            >
              <Definitions
                label='Exit codes'
                look='code'
                items={[
                  ['0', 'The program finished.'],
                  [
                    '1',
                    'The file could not be read, had a syntax error, or left an error or a rejected promise unhandled.',
                  ],
                  ['2', 'The command was wrong. Ichor prints how to use it.'],
                ]}
              />
            </Section>
            <Section
              id='globals'
              title='What programs can use'
              text='Ichor is an engine and not yet a runtime. Programs get the JavaScript standard library, including Intl and Temporal, and a few globals from outside it.'
            >
              <Definitions
                label='Globals'
                look='code'
                items={[
                  [
                    'console',
                    'log, info, warn, error, debug, dir, trace, table, assert, clear, and the group, count and time methods.',
                  ],
                  [
                    'setTimeout, setInterval',
                    <>
                      Timers, with <Code>clearTimeout</Code> and{' '}
                      <Code>clearInterval</Code>.
                    </>,
                  ],
                  [
                    'queueMicrotask',
                    'Runs a function once the current one is done.',
                  ],
                  ['performance.now', 'Milliseconds, with fractions.'],
                ]}
              />
              <p className='text-haze mt-5 max-w-[620px] text-[16px] leading-[1.6]'>
                There is no access to files or the network, and no{' '}
                <Code>process</Code>, <Code>fetch</Code> or <Code>URL</Code>.
              </p>
            </Section>
            <Section
              id='modules'
              title='Modules'
              text={
                <>
                  Modules are found by path, such as <Code>./foo.js</Code> or{' '}
                  <Code>/foo/bar.js</Code>. Package names such as{' '}
                  <Code>react</Code> don&apos;t work.
                </>
              }
            >
              <Commands
                lines={[
                  "import { foo } from './foo.js'",
                  "import bar from './bar.json' with { type: 'json' }",
                  "import baz from './baz.txt' with { type: 'text' }",
                ]}
              />
            </Section>
            <Section
              id='zone'
              title='Time zone'
              text={
                <>
                  Dates use the time zone of the system. Set <Code>TZ</Code> to
                  use another.
                </>
              }
            >
              <Commands lines={['TZ=Asia/Tokyo ichor run foo.js']} />
            </Section>
            <Section
              id='development'
              title='Work on Ichor'
              text='The repository uses just to run its tasks. These need Blood, Node and just.'
            >
              <Definitions
                label='Tasks'
                look='code'
                items={[
                  ['just test', 'Runs the unit tests.'],
                  ['just conformance', 'Runs test262 in the interpreter.'],
                  [
                    'just conformance-compiled',
                    'Runs test262 as machine code. This needs a Mac with Apple silicon.',
                  ],
                  [
                    'just fuzz 1 1000',
                    'Runs 1,000 random programs in several modes and compares what they print, then checks library functions.',
                  ],
                  [
                    'just compare',
                    'Makes random calls to built-in functions in Ichor and Node and compares the results.',
                  ],
                  [
                    "just benchmark 'v8=node'",
                    'Runs Octane in Ichor and Node.',
                  ],
                  [
                    'just web',
                    'Builds this site and serves it. This also needs Bun.',
                  ],
                ]}
              />
            </Section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
