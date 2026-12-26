import { describe, expect, it } from 'vitest';
import {
  buildDependencyGraph,
  detectCycles,
  getAncestors,
  getDependents,
  getDependentsOfMany,
} from '../../src/document/graph.js';
import type { Cell } from '../../src/types.js';

function id(i: number): string {
  return 'c' + i;
}

// Independent Warshall closure on a bit matrix. Do not seed diagonal bits:
// reaching oneself must require at least one edge, including a self-loop.
function verify(adjacency: number[][]): boolean {
  const n = adjacency.length;
  const cells: Cell[] = adjacency.map((deps, i) => ({
    id: id(i),
    type: 'code',
    content: '1',
    dependsOn: deps.map(id),
  }));
  const graph = buildDependencyGraph(cells);
  const order = graph.executionOrder;
  const reach = adjacency.map((deps) => deps.reduce((mask, j) => mask | (1 << j), 0));
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) if (reach[i] & (1 << k)) reach[i] |= reach[k];
  }
  const cyclic = reach.some((mask, i) => Boolean(mask & (1 << i)));
  function check(ok: boolean, property: string) {
    if (!ok) throw new Error(property + ' for adjacency ' + JSON.stringify(adjacency));
  }
  const reports = detectCycles(graph);
  check(reports.length > 0 === cyclic, 'cycle detection');
  for (const path of reports) {
    check(path.length > 0 && new Set(path).size === path.length, 'simple cycle');
    for (let i = 0; i < path.length; i++) {
      const next = path[(i + 1) % path.length];
      check(graph.nodes.get(path[i])?.dependencies.includes(next) === true, 'closed cycle edge');
    }
  }
  const position = new Map(order.map((key, i) => [key, i]));
  check(
    order.length === n && position.size === n && cells.every((c) => position.has(c.id)),
    'permutation'
  );
  if (!cyclic) {
    for (const cell of cells) {
      for (const dep of cell.dependsOn ?? [])
        check(position.get(dep)! < position.get(cell.id)!, 'dependency order');
    }
  }
  const edits = cells.filter((_, i) => i % 2 === 0).map((c) => c.id);
  const affected = new Set(edits);
  for (const key of getDependentsOfMany(graph, edits)) affected.add(key);
  for (let i = 0; i < n; i++) {
    const downstream = getDependents(graph, id(i));
    const actual = new Set(downstream);
    check(actual.size === downstream.length, 'duplicate dependent');
    const upstream = getAncestors(graph, id(i));
    const ancestors = new Set(upstream);
    check(upstream.length === ancestors.size, 'duplicate ancestor');
    for (let j = 0; j < n; j++) {
      const reaches = Boolean(reach[i] & (1 << j));
      check(actual.has(id(j)) === Boolean(reach[j] & (1 << i)), 'dependent closure');
      check(ancestors.has(id(j)) === (i === j || reaches), 'ancestor closure');
    }
    check(
      affected.has(id(i)) === (i % 2 === 0 || Boolean(reach[i] & 0x55555555)),
      'stale set after edits'
    );
  }
  return cyclic;
}

describe('dependency graph compared with transitive closure', () => {
  for (let n = 0; n <= 4; n++) {
    it('checks every directed graph on ' + n + ' cells including loops', () => {
      let acyclic = 0;
      for (let mask = 0; mask < 2 ** (n * n); mask++) {
        const adjacency = Array.from({ length: n }, (_, i) => {
          const row: number[] = [];
          for (let j = 0; j < n; j++) if (mask & (1 << (n * i + j))) row.push(j);
          return row;
        });
        if (!verify(adjacency)) acyclic++;
      }
      // Independent count of labeled DAGs including the empty graph (OEIS A003024).
      expect(acyclic).toBe([1, 1, 3, 25, 543][n]);
    });
  }

  it('checks seeded larger graphs with duplicate edges, back edges and self-loops', () => {
    let seed = 3039;
    function next() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed;
    }
    for (let trial = 0; trial < 128; trial++) {
      const n = 5 + (next() % 24);
      const rows = Array.from({ length: n }, (_, i) => {
        const deps: number[] = [];
        for (let j = i + 1; j < n; j++) if (next() % 5 === 0) deps.push(j);
        return deps;
      });
      rows[0].push(1, 1);
      if (trial % 3 === 1) rows[1].push(0);
      if (trial % 3 === 2) rows[n - 1].push(n - 1);
      expect(verify(rows)).toBe(trial % 3 !== 0);
    }
  });

  it('distinguishes missing references from cycles and excludes missing ancestors', () => {
    const graph = buildDependencyGraph([
      { id: 'x', type: 'code', content: '1', dependsOn: ['missing', 'missing'] },
    ]);
    expect(detectCycles(graph)).toEqual([]);
    expect(graph.executionOrder).toEqual(['missing', 'x']);
    expect(getAncestors(graph, 'x')).toEqual(['x']);
    expect(getAncestors(graph, 'missing')).toEqual([]);
  });
});
