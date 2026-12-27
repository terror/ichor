import { Commands } from '../components/commands';
import { Layout } from '../components/layout';
import { Panel } from '../components/panel';
import { Ranking } from '../components/ranking';
import { PageHeader, Section } from '../components/section';
import { Speed } from '../components/speed';
import {
  type Entry,
  type Results,
  correctnessClaim,
  testRanking,
} from '../lib/engines';
import { REPOSITORY } from '../lib/links';

const TEST262 = 'https://github.com/tc39/test262';
const OCTANE = 'https://github.com/chromium/octane';

function describeDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
}

function describePassed({ engine: { test262 }, score }: Entry): string {
  const { passed, total } = test262!;
  const share = passed === total ? 100 : Math.min(score * 100, 99.99);

  return `${share.toFixed(share === 100 ? 0 : 2)}%, ${(total - passed).toLocaleString()} failed`;
}

export function ComparePage({ results }: { results: Results }) {
  const { engines, machine, measured } = results;
  const correctness = testRanking(engines);
  const claim = correctnessClaim(engines);

  const revisions = [
    ...new Set(correctness.map(({ engine }) => engine.test262!.revision)),
  ];

  return (
    <Layout page='compare/'>
      <PageHeader
        title='Other engines'
        text='The same tests on Ichor and on other engines, wins and losses alike.'
      />
      <div className='mt-16 space-y-20'>
        <Section
          id='correctness'
          title='Correctness'
          text={
            <>
              <a href={TEST262} className='link'>
                test262
              </a>{' '}
              is the test suite of the JavaScript standard. It covers features
              that an engine may not have shipped yet, and those count as
              failures here. Results for the other engines come from{' '}
              <a href='https://test262.fyi' className='link'>
                test262.fyi
              </a>
              , which runs the suite every day. Ichor&apos;s come from its own
              CI.
            </>
          }
        >
          <Panel className='p-5'>
            {correctness.length === 0 ? (
              <p className='text-dim text-[15px]'>No results yet.</p>
            ) : (
              <Ranking
                describe={describePassed}
                entries={correctness}
                label='Share of test262 passed'
                most={1}
              />
            )}
            {claim !== null && (
              <p className='text-haze mt-5 text-[15px] leading-[1.6]'>
                {claim}
              </p>
            )}
            {revisions.length > 1 && (
              <p className='text-dim mt-3 text-[14px] leading-[1.6]'>
                The engines ran different versions of the suite:{' '}
                {revisions.map((revision) => revision.slice(0, 10)).join(', ')}.
              </p>
            )}
          </Panel>
        </Section>
        <Section
          id='speed'
          title='Speed'
          text={
            <>
              <a href={OCTANE} className='link'>
                Octane
              </a>{' '}
              is a benchmark suite from 2012, so it says little about newer
              features. A{' '}
              <a
                href={`${REPOSITORY}/actions/workflows/engines.yaml`}
                className='link'
              >
                public workflow
              </a>{' '}
              runs it on every engine, one after the other, and each score is
              the best of five. Higher is better. Engines that compile to
              machine code are kept apart from those that only interpret.
            </>
          }
        >
          {engines.some((engine) => engine.octane !== null) ? (
            <Speed engines={engines} />
          ) : (
            <Panel className='p-5'>
              <p className='text-dim text-[15px]'>No results yet.</p>
            </Panel>
          )}
        </Section>
        <Section
          id='method'
          title='Check it yourself'
          text={
            engines.length === 0
              ? 'Run the same tests in a copy of the repository.'
              : `Measured on ${describeDate(measured)}${engines.some(({ octane }) => octane !== null) ? `, speed on ${machine}` : ''}. Run the same tests in a copy of the repository. The second command downloads the other engines and needs a Mac with Apple silicon.`
          }
        >
          <Commands lines={['just conformance', 'just benchmark-engines']} />
          {engines.length > 0 && (
            <ul
              aria-label='Versions'
              className='text-haze mt-5 grid gap-x-8 gap-y-1.5 text-[15px] sm:grid-cols-2'
            >
              {engines.map(({ id, name, version }) => (
                <li key={id}>
                  {name} <span className='text-dim'>{version}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </Layout>
  );
}
