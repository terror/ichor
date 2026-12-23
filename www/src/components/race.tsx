import {
  type PointerEvent,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';

import { codeUrl } from '../lib/links';
import {
  BARS,
  type Lane,
  RACERS,
  Track,
  raceSource,
  shuffled,
} from '../lib/race';
import { Button } from './button';

const FASTEST = 7;

const PLACES = ['', '1st', '2nd', '3rd', '4th'];

function Bars({
  lane,
  onDraw,
}: {
  lane: Lane;
  onDraw: (index: number, height: number) => void;
}) {
  const draw = (event: PointerEvent<HTMLDivElement>) => {
    if (event.buttons !== 1) {
      return;
    }

    const { bottom, height, left, width } =
      event.currentTarget.getBoundingClientRect();

    const index = Math.floor(((event.clientX - left) / width) * BARS);
    const value = Math.ceil(((bottom - event.clientY) / height) * BARS);

    if (index >= 0 && index < BARS) {
      onDraw(index, Math.min(Math.max(value, 1), BARS));
    }
  };

  return (
    <div
      aria-hidden='true'
      onPointerDown={draw}
      onPointerMove={draw}
      className='flex h-28 touch-pan-y items-end gap-px sm:h-32'
    >
      {lane.bars.map((value, index) => (
        <div
          key={index}
          className={`flex-1 rounded-t-[2px] ${index === lane.touched || lane.place > 0 ? 'bg-gold' : 'bg-ink-3/60'}`}
          style={{ height: `${(value / BARS) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function RaceTrack({ module }: { module: WebAssembly.Module | null }) {
  const [track] = useState(() => new Track(shuffled()));
  const [speed, setSpeed] = useState(3);
  const race = useSyncExternalStore(track.subscribe, track.snapshot);
  const running = race.state === 'running';

  useEffect(() => {
    if (!running) {
      return;
    }

    let frame = requestAnimationFrame(function step() {
      track.advance(2 ** speed);
      frame = requestAnimationFrame(step);
    });

    return () => cancelAnimationFrame(frame);
  }, [running, speed, track]);

  const start = (bars: number[]) => track.reset(bars);

  return (
    <>
      <div className='mb-5 flex flex-wrap items-center gap-2.5'>
        <Button
          look='solid'
          disabled={module === null}
          onClick={() => (running ? track.pause() : track.run(module!))}
        >
          {running ? 'Pause' : race.state === 'paused' ? 'Go on' : 'Race'}
        </Button>
        <Button onClick={() => start(shuffled())}>Shuffle</Button>
        <Button
          onClick={() =>
            start(Array.from({ length: BARS }, (_, i) => BARS - i))
          }
        >
          Reverse
        </Button>
        <Button
          onClick={() =>
            start(Array.from({ length: BARS }, (_, i) => (i ^ 1) + 1))
          }
        >
          Nearly sorted
        </Button>
        <label className='text-ink-2 flex items-center gap-3 font-mono text-[13px] sm:ml-auto'>
          <span className='w-[15ch] text-right tabular-nums'>
            {2 ** speed} {speed === 0 ? 'step' : 'steps'} a frame
          </span>
          <input
            type='range'
            min={0}
            max={FASTEST}
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
            className='accent-gold w-28'
          />
        </label>
      </div>
      <div className='grid gap-3 sm:grid-cols-2'>
        {race.lanes.map((lane, index) => (
          <div
            key={lane.name}
            className='rounded-[14px] p-4 shadow-[0_0_0_1px_#ffffff1a]'
          >
            <div className='mb-3 flex items-baseline justify-between gap-3 font-mono text-[13px]'>
              <a
                href={codeUrl(raceSource(RACERS[index].code, track.start))}
                title='Open this program in the playground'
                className='hover:text-gold transition-colors'
              >
                {lane.name} <span className='text-ink-3'>↗</span>
              </a>
              <span role='status' className='text-gold'>
                {PLACES[lane.place]}
              </span>
              <span className='text-ink-3 ml-auto tabular-nums'>
                {lane.steps.toLocaleString()} steps
              </span>
            </div>
            <Bars lane={lane} onDraw={(at, height) => track.draw(at, height)} />
          </div>
        ))}
      </div>
    </>
  );
}
