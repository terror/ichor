import type { Inspect, Kind } from './ichor';

export type Draft = { kind: Kind; source: string };

const KEY = 'ichor-playground';

const pipe = async (
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream
) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(stream)
    ).arrayBuffer()
  );

export async function pack({ kind, source }: Draft): Promise<string> {
  const bytes = await pipe(
    new TextEncoder().encode(source),
    new CompressionStream('deflate-raw')
  );

  const text = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

  return `#${kind}=${btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

export async function unpack(hash: string): Promise<Draft> {
  const [, name, value] = hash.match(/^#(code|script|module)=(.*)$/s) ?? [];

  if (name === undefined) {
    throw new Error('the link holds no program');
  }

  if (name === 'code') {
    return { kind: 'script', source: decodeURIComponent(value) };
  }

  const text = atob(value.replaceAll('-', '+').replaceAll('_', '/'));

  const bytes = await pipe(
    Uint8Array.from(text, (character) => character.charCodeAt(0)),
    new DecompressionStream('deflate-raw')
  );

  return { kind: name as Kind, source: new TextDecoder().decode(bytes) };
}

export function save(draft: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    return;
  }
}

export function saved(): Draft | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function settle(inspect: Inspect, { kind, source }: Draft): Kind {
  const parses = (kind: Kind) => inspect(source, kind).errors.length === 0;

  return kind === 'script' && !parses('script') && parses('module')
    ? 'module'
    : kind;
}
