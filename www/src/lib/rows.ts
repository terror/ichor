import type { Scope, Span, SyntaxNode } from './ichor';

export type Row = Span & {
  path: string;
  depth: number;
  field: string;
  label: string;
  detail: string;
  open: boolean | null;
};

type Child = { field: string; node: SyntaxNode };

function isNode(value: unknown): value is SyntaxNode {
  return typeof value === 'object' && value !== null && 'type' in value;
}

export function childrenOf(node: SyntaxNode): Child[] {
  return Object.entries(node).flatMap(([field, value]) => {
    if (Array.isArray(value)) {
      return value.flatMap((node, index) =>
        isNode(node) ? [{ field: `${field}[${index}]`, node }] : []
      );
    }

    return isNode(value) ? [{ field, node: value }] : [];
  });
}

function detailOf(node: SyntaxNode): string {
  const detail = node.name ?? node.raw ?? node.operator ?? node.kind;

  return typeof detail === 'string' ? detail : '';
}

export function treeRows(
  tree: SyntaxNode,
  collapsed: ReadonlySet<string>
): Row[] {
  const rows: Row[] = [];
  const pending = [{ depth: 0, field: '', node: tree, path: '' }];

  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const { depth, field, node, path } = next;
    const children = childrenOf(node);
    const open = collapsed.size === 0 || !collapsed.has(path);

    rows.push({
      start: node.start,
      end: node.end,
      path,
      depth,
      field,
      label: node.type,
      detail: detailOf(node),
      open: children.length === 0 ? null : open,
    });

    if (open) {
      for (const child of children.reverse()) {
        pending.push({
          depth: depth + 1,
          field: child.field,
          node: child.node,
          path: `${path}/${child.field}`,
        });
      }
    }
  }

  return rows;
}

export function scopeRows(
  scopes: Scope[],
  collapsed: ReadonlySet<string>
): Row[] {
  const depths: number[] = [];
  const hidden: boolean[] = [];
  const parents = new Set(scopes.map((scope) => scope.parent));

  return scopes.flatMap((scope, index) => {
    const parent = scope.parent - 1;
    const depth = parent < 0 ? 0 : depths[parent] + 1;
    const path = `${index}`;
    const open = !collapsed.has(path);
    const concealed = parent >= 0 && hidden[parent];

    depths.push(depth);
    hidden.push(concealed || !open);

    if (concealed) {
      return [];
    }

    const { start, end, kind, variables } = scope;
    const row = {
      start,
      end,
      path,
      depth,
      field: '',
      label: kind,
      detail: '',
      open: variables.length > 0 || parents.has(index + 1) ? open : null,
    };

    const inner = variables.map((variable, position) => ({
      start: variable.start,
      end: variable.end,
      path: `${path}/${position}`,
      depth: depth + 1,
      field: variable.name,
      label: variable.kind,
      detail: variable.captured ? 'captured' : '',
      open: null,
    }));

    return open ? [row, ...inner] : [row];
  });
}

export function rowAt(rows: Row[], position: number): number {
  let found = -1;

  rows.forEach((row, index) => {
    const inside = row.start <= position && position <= row.end;

    if (inside && (found < 0 || row.depth > rows[found].depth)) {
      found = index;
    }
  });

  return found;
}
