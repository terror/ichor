import { Ahead } from '../components/ahead';
import { Dots } from '../components/dots';
import { Examples } from '../components/examples';
import { Hero } from '../components/hero';
import { Install } from '../components/install';
import { Layout } from '../components/layout';
import { RaceTrack } from '../components/race';
import { Section } from '../components/section';
import { Standing } from '../components/standing';
import { pageUrl } from '../lib/links';
import { useModule } from '../lib/use-module';

export function Home() {
  const { failed, module } = useModule();

  return (
    <Layout page=''>
      <Hero failed={failed} module={module} />
      <div className='mt-24 space-y-20 md:mt-28 md:space-y-28'>
        <Section
          id='examples'
          title='Examples'
          text='Complete programs, running on this page. Change one and it starts again.'
        >
          <Examples module={module} />
        </Section>
        <Section
          id='ahead'
          title='JavaScript your browser may not have'
          text='Ichor has every feature that test262 covers, including proposals that are not in every browser yet. Each of these runs here in both.'
        >
          <Ahead module={module} />
        </Section>
        <Section
          id='dots'
          title='Draw with a function'
          text='Write one expression, and Ichor works it out for all 256 dots on every frame. If yours never ends, the page keeps going, because the engine stops when its budget runs out.'
        >
          <Dots module={module} />
        </Section>
        <Section
          id='race'
          title='Watch it run, step by step'
          text='Ichor can run for a few steps, stop, and carry on later. These four sorts each have their own copy of it, and every frame they all get the same number of steps. Draw on the bars to change what they sort.'
        >
          <RaceTrack module={module} />
        </Section>
        <Section
          id='standing'
          title='Where it stands'
          text='What has been measured, and what is still to come. Speed is measured with Octane, a benchmark suite from 2012.'
        >
          <Standing />
        </Section>
        <Section
          id='install'
          title='Install'
          text={
            <>
              One file of about 9 MB that needs nothing beside it. Then write{' '}
              <a
                href={`${pageUrl('docs/')}start/first-program/`}
                className='link'
              >
                your first program
              </a>
              .
            </>
          }
        >
          <Install />
        </Section>
      </div>
    </Layout>
  );
}
