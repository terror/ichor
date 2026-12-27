import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

import { createInspect } from './ichor';
import { Runner } from './runner';

const DELAY = 200;
const LIMIT = 15_000;

export function useProgram({
  active = true,
  module,
  source,
}: {
  active?: boolean;
  module: WebAssembly.Module | null;
  source: string;
}) {
  const [runner] = useState(() => new Runner());
  const [round, setRound] = useState(0);
  const run = useSyncExternalStore(runner.subscribe, runner.snapshot);

  const inspect = useMemo(
    () => (module === null ? null : createInspect(module)),
    [module]
  );

  const problems = useMemo(
    () => inspect?.(source, 'script').errors ?? [],
    [inspect, source]
  );

  useEffect(() => runner.close, [runner]);

  useEffect(() => {
    if (!active || module === null) {
      return;
    }

    const start = setTimeout(
      () => runner.start({ module, source, kind: 'script' }),
      DELAY
    );

    const stop = setTimeout(runner.stop, DELAY + LIMIT);

    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      runner.stop();
    };
  }, [active, module, round, runner, source]);

  return {
    problems,
    run,
    restart: useCallback(() => setRound((round) => round + 1), []),
  };
}
