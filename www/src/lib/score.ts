import score from '../../../test262/score.json';

export function describeScore(message: string) {
  const [passed, total] = message.split('/');

  return { passed, total, complete: passed === total };
}

export const SCORE = describeScore(score.message);
