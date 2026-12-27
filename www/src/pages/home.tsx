import { Anatomy } from '../components/anatomy';
import { Definitions } from '../components/definitions';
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
    'Translates code that keeps running into machine code, one instruction at a time.',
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

export function Home() {
  const { failed, module } = useModule();
  const { complete, passed, total } = SCORE;

  return (
    <Layout page=''>
      <Hero failed={failed} module={module} />
      <div className='mt-24 space-y-20 md:mt-28 md:space-y-28'>
        <Section
          id='quiz'
          title='Guess the result'
          text='Short expressions with surprising answers. The engine decides who is right.'
        >
          <Quiz module={module} />
        </Section>
        <Section
          id='race'
          title='Watch it run, step by step'
          text='Four sorts, each in its own copy of Ichor. Every frame they all get the same number of steps, where a step is one turn of a loop or one call. Draw on the bars to change what they sort.'
        >
          <RaceTrack module={module} />
        </Section>
        <Section
          id='duel'
          title='Compare it with your browser'
          text='This page writes random JavaScript, runs it in Ichor and in the engine your browser came with, and compares the answers.'
        >
          <Duel module={module} />
        </Section>
        <Section
          id='inside'
          title='See the syntax tree'
          text="Ichor's parser runs as you type. Each box is a node of the syntax tree it built."
        >
          <Anatomy module={module} />
        </Section>
        <Section
          id='stages'
          title='From text to machine code'
          text='All of it is written in Blood. Machine code runs on macOS, Linux and Windows. In a browser, this page included, Ichor interprets.'
        >
          <Definitions items={STAGES} label='Stages' />
        </Section>
        <Section
          id='classes'
          title='Hidden classes'
          text="Objects that get the same properties in the same order share a hidden class, which is what makes reading them quick. This one is an illustration of the rule and doesn't run the engine."
        >
          <Shapes />
        </Section>
        <Section
          id='checks'
          title='Tested on every push'
          text={
            <>
              <a href='https://github.com/tc39/test262' className='link'>
                test262
              </a>{' '}
              is the test suite of the JavaScript standard. Ichor passes{' '}
              {complete ? `all ${total}` : `${passed} of its ${total}`} tests.
              It only covers what somebody thought to test, so there is more.
            </>
          }
        >
          <Definitions items={CHECKS} label='Checks' />
          {results.engines.length > 0 && (
            <p className='mt-6 text-[16px]'>
              <a href={pageUrl('compare/')} className='link'>
                See how other engines do on the same tests
              </a>
            </p>
          )}
        </Section>
        <Section
          id='install'
          title='Install'
          text={
            <>
              The command line runs JavaScript files. The{' '}
              <a href={pageUrl('docs/')} className='link'>
                documentation
              </a>{' '}
              says what they can use, and the{' '}
              <a href={REPOSITORY} className='link'>
                source
              </a>{' '}
              is all there.
            </>
          }
        >
          <Install />
        </Section>
      </div>
    </Layout>
  );
}
