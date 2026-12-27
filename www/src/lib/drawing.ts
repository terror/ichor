const DRAWN = /[\u2500-\u25cf].*\n/;

export function textStyle(text: string): string {
  return DRAWN.test(text) ? 'font-drawing leading-[1.2]' : 'font-mono';
}
