export function describePosition(source: string, offset: number): string {
  const before = source.slice(0, offset).split(/\r\n|[\n\r\u2028\u2029]/);

  return `${before.length}:${before[before.length - 1].length + 1}`;
}
