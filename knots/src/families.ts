import { analyzeDiagram, type Crossing, type PlanarDiagram } from './diagram.js';

// Join the four ports of each twist crossing to their neighbours. Auxiliary
// wire nodes also represent through strands, including crossing-free circles.
class Wiring {
  private readonly parent: number[] = [];
  private readonly over: number[] = [];
  private readonly ports: number[] = [];
  wire(): number {
    const i = this.parent.length;
    this.parent.push(i);
    return i;
  }
  private root(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]];
      x = this.parent[x];
    }
    return x;
  }
  join(a: number, b: number): void {
    this.parent[this.root(a)] = this.root(b);
  }
  twist(ends: number[], i: number, amount: number): void {
    for (let k = 0; k < Math.abs(amount); k++) {
      const ports = Array.from({ length: 4 }, () => this.wire());
      this.ports.push(...ports);
      this.over.push(amount > 0 ? 0 : 1);
      this.join(ends[i], ports[0]);
      this.join(ends[i + 1], ports[1]);
      ends[i] = ports[3];
      ends[i + 1] = ports[2];
    }
  }
  finish(): PlanarDiagram {
    const labels = new Map<number, number>();
    const first = new Map<number, number>();
    const peer = Array<number>(this.ports.length);
    const edges = this.ports.map((wire, i) => {
      const id = this.root(wire);
      const j = first.get(id);
      if (j === undefined) {
        first.set(id, i);
        labels.set(id, labels.size + 1);
      } else {
        peer[j] = i;
        peer[i] = j;
      }
      return labels.get(id)!;
    });
    const circles = this.parent.filter((p, i) => i === p && !first.has(i)).length;
    // Orient each unvisited component from its first port in crossing order.
    const visited = new Uint8Array(edges.length);
    for (let start = 0; start < edges.length; start++) {
      if (visited[start]) continue;
      let i = start;
      while (!visited[i]) {
        edges[i] = -edges[i];
        visited[i] = visited[i ^ 2] = 1;
        i = peer[i ^ 2];
      }
    }
    const crossings = this.over.map((o, k): Crossing => {
      const base = 4 * k;
      const start = edges[base + o] < 0 ? o : o + 2;
      const edge = (j: number) => edges[base + ((start + j) % 4)];
      return [edge(0), edge(1), edge(2), edge(3)];
    });
    const diagram = { crossings, circles };
    analyzeDiagram(diagram);
    return diagram;
  }
}

function check(twists: readonly number[]): void {
  if (
    !Array.isArray(twists) ||
    twists.length === 0 ||
    twists.length > 4096 ||
    Array.from(twists).some((x) => !Number.isInteger(x)) ||
    twists.reduce((n, x) => n + Math.abs(x), 0) > 4096
  )
    throw new RangeError('Expected 1 to 4096 integers with at most 4096 total twists');
}

/**
 * Four-plat of the continued fraction [a₁,a₂,…], using σ₂^a₁ σ₁^-a₂ σ₂^a₃ ⋯.
 * @example twoBridgeLink([2,2]).crossings.length // 4
 */
export function twoBridgeLink(twists: readonly number[]): PlanarDiagram {
  check(twists);
  const a = [...twists];
  // Split the last term x as [x−s,s] for s=±1 to end on the middle pair.
  if (a.length % 2 === 0) {
    const x = a.pop()!,
      s = x < 0 ? -1 : 1;
    a.push(x - s, s);
    check(a);
  }
  const t = new Wiring();
  const ends = Array.from({ length: 4 }, () => t.wire());
  t.join(ends[0], ends[1]);
  t.join(ends[2], ends[3]);
  a.forEach((v, i) => t.twist(ends, i % 2 ? 0 : 1, i % 2 ? -v : v));
  t.join(ends[0], ends[1]);
  t.join(ends[2], ends[3]);
  return t.finish();
}

/**
 * Cyclically join adjacent top and bottom ends of signed two-strand twist boxes.
 * @example pretzelLink([3,3,3]).crossings.length // 9
 */
export function pretzelLink(twists: readonly number[]): PlanarDiagram {
  check(twists);
  const t = new Wiring();
  const top = twists.map(() => [t.wire(), t.wire()]);
  const bottom = top.map((pair, i) => {
    const ends = pair.slice();
    t.twist(ends, 0, twists[i]);
    return ends;
  });
  for (const row of [top, bottom])
    row.forEach((pair, i) => t.join(pair[1], row[(i + 1) % row.length][0]));
  return t.finish();
}
