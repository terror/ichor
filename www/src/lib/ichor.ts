export type Kind = 'script' | 'module';

export type Span = { start: number; end: number };

export type Problem = Span & { message: string };

export type SyntaxNode = Span & { type: string; [field: string]: unknown };

export type Variable = Span & { name: string; kind: string; captured: boolean };

export type Scope = Span & {
  kind: string;
  parent: number;
  variables: Variable[];
};

export type Inspection = {
  errors: Problem[];
  tree: SyntaxNode | null;
  scopes: Scope[];
};

export type Level =
  'log' | 'info' | 'warn' | 'error' | 'debug' | 'result' | 'clear';

export type PartKind =
  | 'plain'
  | 'string'
  | 'number'
  | 'keyword'
  | 'symbol'
  | 'function'
  | 'muted'
  | 'error';

export type Line = {
  level: Level;
  depth: number;
  position: number;
  parts: [PartKind, string][];
};

export type Session = {
  advance: (budget: number) => number;
  output: () => Line[];
};

export type Inspect = (source: string, kind: Kind) => Inspection;

type Exports = {
  memory: WebAssembly.Memory;
  __wasm_call_ctors: () => void;
  blood_alloc: (size: number, align: number) => number;
  blood_free: (pointer: number, size: number) => void;
  ichor_advance: (session: bigint, budget: number, now: number) => number;
  ichor_inspect: (
    source: number,
    length: number,
    module: number,
    out: number,
    capacity: number
  ) => number;
  ichor_output: (session: bigint, out: number, capacity: number) => number;
  ichor_start: (
    source: number,
    length: number,
    zone: number,
    zoneLength: number,
    module: number,
    now: number,
    seed: number
  ) => bigint;
};

const ALIGN = 16;

export const RUNNING = -1;
export const FINISHED = -2;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function connect(module: WebAssembly.Module) {
  const instance = new WebAssembly.Instance(module, {});
  const wasm = instance.exports as unknown as Exports;

  const alloc = (size: number) => {
    const pointer = wasm.blood_alloc(size, ALIGN) >>> 0;

    if (pointer === 0) {
      throw new RangeError('out of memory');
    }

    return pointer;
  };

  wasm.__wasm_call_ctors();

  let capacity = 1 << 16;
  let out = alloc(capacity);

  return {
    wasm,
    read(write: (out: number, capacity: number) => number) {
      let length = write(out, capacity) >>> 0;

      if (length > capacity) {
        wasm.blood_free(out, capacity);
        capacity = length * 2;
        out = alloc(capacity);
        length = write(out, capacity) >>> 0;
      }

      return JSON.parse(
        decoder.decode(new Uint8Array(wasm.memory.buffer, out, length))
      );
    },
    send<T>(source: string, call: (pointer: number, length: number) => T): T {
      const bytes = encoder.encode(source);
      const size = bytes.length + 1;
      const pointer = alloc(size);

      new Uint8Array(wasm.memory.buffer).set(bytes, pointer);

      const result = call(pointer, bytes.length);

      wasm.blood_free(pointer, size);

      return result;
    },
  };
}

function instantiate(module: WebAssembly.Module): Inspect {
  const { wasm, read, send } = connect(module);

  return (source, kind) =>
    send(source, (pointer, length) =>
      read((out, capacity) =>
        wasm.ichor_inspect(
          pointer,
          length,
          kind === 'module' ? 1 : 0,
          out,
          capacity
        )
      )
    );
}

const now = () => performance.timeOrigin + performance.now();

export function createSession(
  module: WebAssembly.Module,
  source: string,
  kind: Kind
): Session {
  const { wasm, read, send } = connect(module);

  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();

  const session = send(source, (pointer, length) =>
    send(timeZone, (zone, zoneLength) =>
      wasm.ichor_start(
        pointer,
        length,
        zone,
        zoneLength,
        kind === 'module' ? 1 : 0,
        now(),
        crypto.getRandomValues(new Uint32Array(1))[0]
      )
    )
  );

  return {
    advance: (budget) => wasm.ichor_advance(session, budget, now()),
    output: () =>
      read((out, capacity) => wasm.ichor_output(session, out, capacity)),
  };
}

export function createInspect(module: WebAssembly.Module): Inspect {
  let inspect = instantiate(module);

  return (source, kind) => {
    try {
      return inspect(source, kind);
    } catch (error) {
      inspect = instantiate(module);

      const message =
        error instanceof RangeError
          ? 'source is too large or too deeply nested for this browser'
          : 'the parser crashed on this source';

      return {
        errors: [{ start: 0, end: 0, message }],
        tree: null,
        scopes: [],
      };
    }
  };
}

export async function loadModule(url: string): Promise<WebAssembly.Module> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`failed to load ${url}: ${response.status}`);
  }

  return WebAssembly.compile(await response.arrayBuffer());
}
