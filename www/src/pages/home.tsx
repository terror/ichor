import type { ReactNode } from 'react';

import { Anatomy } from '../components/anatomy';
import { Duel } from '../components/duel';
import { Hero } from '../components/hero';
import { Install } from '../components/install';
import { Layout } from '../components/layout';
import { Quiz } from '../components/quiz';
import { RaceTrack } from '../components/race';
import { Section } from '../components/section';
import { Shapes } from '../components/shapes';
import results from '../data/engines.json';
import { REPOSITORY, pageUrl } from '../lib/links';
import { SCORE } from '../lib/score';
import { useModule } from '../lib/use-module';

const LINK = 'text-soft hover:text-ink underline underline-offset-4';

const STAGES: [string, string][] = [
  [
    'Parser',
    'Turns source into a flat syntax tree and a table of scopes. The playground shows you both.',
  ],
  [
    'Bytecode',
    'A compact program for a machine with registers, made from the tree.',
  ],
  [
    'Interpreter',
    'Runs the bytecode. Every value fits in 64 bits, and property reads remember where they last found something.',
  ],
  [
    'Baseline compiler',
    'Translates code that keeps running into ARM64 machine code, one instruction at a time.',
  ],
  [
    'Optimizing compiler',
    'Compiles the busiest code again, using the types it has seen. When a guess turns out wrong, the code goes back a tier.',
  ],
  [
    'Regular expressions',
    'Have a matcher of their own, and also become machine code.',
  ],
];

const CHECKS: [string, string][] = [
  [
    'Twice through test262',
    'Every push runs the whole suite in the interpreter, then again as machine code.',
  ],
  [
    'Random programs',
    'Each one runs in the interpreter, compiled, compiled from the first line, and with the garbage collector running nonstop. All must print the same. 20,000 more run every night.',
  ],
  [
    'Other engines',
    'Random calls to built-in functions run in Ichor, V8 and JavaScriptCore. When the answers differ, the text of the standard decides.',
  ],
  [
    'Tests written by the standard',
    'A tool called ESMeta reads the specification and writes thousands of programs from it. Those run on every push too.',
  ],
  [
    'Laws',
    'Library functions are checked against exact arithmetic and against rules that must always hold.',
  ],
];

function Points({ items }: { items: [string, string][] }) {
  return (
    <dl className='grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3'>
      {items.map(([name, text]) => (
        <div key={name}>
          <dt className='text-[17px] font-[540]'>{name}</dt>
          <dd className='text-ink-2 mt-1.5 text-[15px] leading-[1.6] text-pretty'>
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <h3 className='mt-12 mb-2 text-[20px] font-[540] tracking-[-0.02em]'>
      {children}
    </h3>
  );
}

export function Home() {
  const { failed, module } = useModule();
  const { complete, passed, total } = SCORE;

  return (
    <Layout page=''>
      <Hero />
      <div className='mx-auto max-w-[1120px] px-5 pb-20 sm:px-6 sm:pb-28'>
        <Quiz module={module} />
        {failed && (
          <p className='text-ink-2 mt-3 text-[15px]'>
            The engine did not load, so nothing here will run. Reload the page
            to try again.
          </p>
        )}
      </div>
      <Section
        id='race'
        title='Slow it down until you can see it think.'
        text='Four sorts, each in its own copy of Ichor. Every frame they all get the same number of steps, where a step is one turn of a loop or one call. Draw on the bars to change what they sort.'
      >
        <RaceTrack module={module} />
      </Section>
      <Section
        id='duel'
        title='Pit it against your browser.'
        text='This page writes random JavaScript, runs it in Ichor and in the engine your browser came with, and compares the answers.'
      >
        <Duel module={module} />
      </Section>
      <Section
        id='inside'
        title='Take it apart.'
        text="Ichor's parser runs as you type. Each box is a node of the syntax tree it built."
      >
        <Anatomy module={module} />
        <Label>From text to machine code</Label>
        <p className='text-ink-2 mb-6 max-w-[620px] text-[15px] leading-[1.65]'>
          All of it is written in Blood. Machine code runs on ARM64, on macOS
          and Linux. Everywhere else, this page included, Ichor interprets.
        </p>
        <Points items={STAGES} />
        <Label>Hidden classes</Label>
        <p className='text-ink-2 mb-6 max-w-[620px] text-[15px] leading-[1.65]'>
          Objects that get the same properties in the same order share a hidden
          class, which is what makes reading them quick. This one is an
          illustration of the rule and doesn&apos;t run the engine.
        </p>
        <Shapes />
      </Section>
      <Section
        id='checks'
        title='Checked from every side.'
        text={
          <>
            <a href='https://github.com/tc39/test262' className={LINK}>
              test262
            </a>{' '}
            is the test suite of the JavaScript standard.{' '}
            {complete
              ? 'Ichor passes all of it, and that only covers what somebody thought to test.'
              : 'It only covers what somebody thought to test, so there is more.'}
          </>
        }
      >
        <p className='mb-10'>
          <span className='text-gold block text-[52px] leading-none font-[540] tracking-[-0.05em] tabular-nums sm:text-[88px]'>
            {passed}
          </span>
          <span className='text-ink-3 mt-2 block text-[15px]'>
            of {total} tests in test262 passed
          </span>
        </p>
        <Points items={CHECKS} />
        {results.engines.length > 0 && (
          <p className='mt-10 text-[16px]'>
            <a href={pageUrl('compare/')} className={LINK}>
              See how other engines do on the same tests
            </a>
          </p>
        )}
      </Section>
      <Section
        id='install'
        title='Run it yourself.'
        text={
          <>
            Ichor is young, and the command line does one thing: it runs
            JavaScript files. The{' '}
            <a href={pageUrl('docs/')} className={LINK}>
              documentation
            </a>{' '}
            says what they can use, and the{' '}
            <a href={REPOSITORY} className={LINK}>
              source
            </a>{' '}
            is all there.
          </>
        }
      >
        <Install />
      </Section>
    </Layout>
  );
}
