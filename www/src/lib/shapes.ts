export type Shape = { path: string; key: string; depth: number };

export function shapePath(keys: readonly string[]): string {
  return ['{}', ...keys].join(' › ');
}

export function shapeTree(objects: readonly (readonly string[])[]): Shape[] {
  const shapes = new Map<string, Shape>();

  for (const keys of objects) {
    for (let depth = 0; depth <= keys.length; depth++) {
      const path = shapePath(keys.slice(0, depth));

      shapes.set(path, { path, key: keys[depth - 1] ?? '{}', depth });
    }
  }

  return [...shapes.values()].sort((a, b) => (a.path < b.path ? -1 : 1));
}
