export type Mode = 'jit' | 'interpreter';

export type Engine = {
  id: string;
  name: string;
  version: string;
  mode: Mode;
  test262: { passed: number; total: number; revision: string } | null;
  octane: { overall?: number; tests: Record<string, number> } | null;
};

export type Results = { measured: string; machine: string; engines: Engine[] };

export type Entry = { engine: Engine; score: number };

export const OVERALL = 'Overall';

export const MODES: { mode: Mode; name: string }[] = [
  { mode: 'jit', name: 'With a JIT compiler' },
  { mode: 'interpreter', name: 'Interpreters' },
];

export function isIchor({ id }: Engine): boolean {
  return id.startsWith('ichor');
}

export function testNames(engines: Engine[]): string[] {
  const names = engines.flatMap(({ octane }) =>
    Object.keys(octane?.tests ?? {})
  );

  return [...new Set(names)].sort();
}

export function speedRanking(
  engines: Engine[],
  mode: Mode,
  test: string
): Entry[] {
  return engines
    .filter((engine) => engine.mode === mode)
    .flatMap((engine) => {
      const { octane } = engine;
      const score = test === OVERALL ? octane?.overall : octane?.tests[test];

      return score === undefined ? [] : [{ engine, score }];
    })
    .sort((a, b) => b.score - a.score);
}

export function testRanking(engines: Engine[]): Entry[] {
  return engines
    .flatMap((engine) =>
      engine.test262 === null
        ? []
        : [{ engine, score: engine.test262.passed / engine.test262.total }]
    )
    .sort((a, b) => b.score - a.score);
}

function comparable(ranking: Entry[]): boolean {
  const suites = ranking.map(
    ({ engine }) => `${engine.test262?.revision} ${engine.test262?.total}`
  );

  return new Set(suites).size === 1;
}

function place(ranking: Entry[]) {
  const ours = ranking.find(({ engine }) => isIchor(engine));
  const others = ranking.filter(({ engine }) => !isIchor(engine));

  return ours === undefined || others.length === 0
    ? null
    : {
        ours,
        others,
        behind: others.filter(({ score }) => score >= ours.score),
      };
}

export function correctnessClaim(engines: Engine[]): string | null {
  const ranking = testRanking(engines);
  const placed = place(ranking);

  if (placed === null || !comparable(ranking)) {
    return null;
  }

  const { behind, others } = placed;

  return behind.length === 0
    ? `Ichor passes more of test262 than ${[...new Set(others.map(({ engine }) => engine.name))].join(', ')}.`
    : `Ichor doesn't lead here: ${behind.map(({ engine }) => engine.name).join(', ')} passed at least as much.`;
}

export function speedClaim(engines: Engine[], mode: Mode): string | null {
  const placed = place(speedRanking(engines, mode, OVERALL));

  if (placed === null) {
    return null;
  }

  const { behind, others, ours } = placed;

  if (behind.length === 0) {
    const ratio = (ours.score / others[0].score).toFixed(1);

    return `Ichor scores highest overall, ${ratio}× ${others[0].engine.name}.`;
  }

  const ratio = (behind[0].score / ours.score).toFixed(1);

  return `Ichor places ${behind.length + 1} of ${others.length + 1} overall. ${behind[0].engine.name} scores ${ratio}× as high.`;
}
