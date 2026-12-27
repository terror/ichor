export type Page = '' | 'playground/' | 'compare/' | 'docs/' | 'changelog/';

const BASE = import.meta.env.BASE_URL ?? '/';

const CODE = '#code=';

export const REPOSITORY = 'https://github.com/terror/ichor';

export const WASM = `${BASE}ichor.wasm`;

export function pageUrl(page: Page): string {
  return `${BASE}${page}`;
}

export function codeUrl(source: string): string {
  return `${pageUrl('playground/')}${CODE}${encodeURIComponent(source)}`;
}

export function readCode(hash: string): string | null {
  if (!hash.startsWith(CODE)) {
    return null;
  }

  try {
    return decodeURIComponent(hash.slice(CODE.length));
  } catch {
    return null;
  }
}

export function forward(hash: string): string | null {
  if (hash === '#playground') {
    return pageUrl('playground/');
  }

  return hash.startsWith(CODE) ? `${pageUrl('playground/')}${hash}` : null;
}
