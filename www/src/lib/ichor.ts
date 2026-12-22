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

export type Inspect = (source: string, kind: Kind) => Inspection;

type Exports = {
  memory: WebAssembly.Memory;
  __wasm_call_ctors: () => void;
  blood_alloc: (size: number, align: number) => number;
  blood_free: (pointer: number, size: number) => void;
  ichor_inspect: (
    source: number,
    length: number,
    module: number,
    out: number,
    capacity: number
  ) => number;
};

const ALIGN = 16;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function instantiate(module: WebAssembly.Module): Inspect {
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

  return (source, kind) => {
    const bytes = encoder.encode(source);
    const size = bytes.length + 1;
    const input = alloc(size);

    new Uint8Array(wasm.memory.buffer).set(bytes, input);

    const run = () =>
      wasm.ichor_inspect(
        input,
        bytes.length,
        kind === 'module' ? 1 : 0,
        out,
        capacity
      ) >>> 0;

    let length = run();

    if (length > capacity) {
      wasm.blood_free(out, capacity);
      capacity = length * 2;
      out = alloc(capacity);
      length = run();
    }

    wasm.blood_free(input, size);

    return JSON.parse(
      decoder.decode(new Uint8Array(wasm.memory.buffer, out, length))
    );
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

export async function loadInspect(url: string): Promise<Inspect> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`failed to load ${url}: ${response.status}`);
  }

  return createInspect(await WebAssembly.compile(await response.arrayBuffer()));
}
