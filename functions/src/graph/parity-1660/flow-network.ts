/**
 * Sparse residual flow network used by the cut, path, connectivity and cost-flow functions
 * (#1660, #1661).
 *
 * `maxFlow` (`graph/optimization.ts`) works on a dense capacity matrix. The functions here solve
 * hundreds of small unit-capacity problems on split-vertex networks, stop at a flow limit and read
 * the residual arcs, so they need an arc list.
 *
 * @packageDocumentation
 */

/** Residual network with Dinic's maximum flow. Arc `a` and its reverse are `a` and `a ^ 1`. */
export class FlowNetwork {
  readonly head: number[][];
  readonly target: number[] = [];
  readonly residual: number[] = [];
  private readonly initial: number[] = [];

  constructor(readonly size: number) {
    this.head = Array.from({ length: size }, () => []);
  }

  /** Add an arc and its reverse; return the index of the forward arc. */
  addArc(u: number, v: number, capacity: number, reverseCapacity = 0): number {
    const id = this.target.length;
    this.target.push(v, u);
    this.residual.push(capacity, reverseCapacity);
    this.initial.push(capacity, reverseCapacity);
    this.head[u].push(id);
    this.head[v].push(id + 1);
    return id;
  }

  /** Remove all flow. */
  reset(): void {
    for (let i = 0; i < this.initial.length; i++) this.residual[i] = this.initial[i];
  }

  /** Net flow on arc `a` (negative when it runs from the head to the tail of an undirected arc). */
  flow(a: number): number {
    return this.initial[a] - this.residual[a];
  }

  /** Push a maximum flow from `s` to `t`, but stop when the value reaches `limit`. */
  maxFlow(s: number, t: number, limit = Infinity): number {
    let total = 0;
    const level = new Int32Array(this.size);
    const cursor = new Int32Array(this.size);
    while (total < limit && this.buildLevels(s, t, level)) {
      cursor.fill(0);
      for (;;) {
        const pushed = this.pushPath(s, t, level, cursor, limit - total);
        if (pushed === 0) break;
        total += pushed;
        if (total >= limit) break;
      }
    }
    return total;
  }

  /** Vertices that `s` reaches in the residual network. */
  reachable(s: number): Uint8Array {
    const seen = new Uint8Array(this.size);
    seen[s] = 1;
    const queue = [s];
    for (let h = 0; h < queue.length; h++) {
      for (const a of this.head[queue[h]]) {
        const v = this.target[a];
        if (this.residual[a] > 0 && seen[v] === 0) {
          seen[v] = 1;
          queue.push(v);
        }
      }
    }
    return seen;
  }

  private buildLevels(s: number, t: number, level: Int32Array): boolean {
    level.fill(-1);
    level[s] = 0;
    const queue = [s];
    for (let h = 0; h < queue.length; h++) {
      const u = queue[h];
      for (const a of this.head[u]) {
        const v = this.target[a];
        if (this.residual[a] > 0 && level[v] === -1) {
          level[v] = level[u] + 1;
          queue.push(v);
        }
      }
    }
    return level[t] !== -1;
  }

  /** One augmenting path in the level graph, found without recursion. */
  private pushPath(
    s: number,
    t: number,
    level: Int32Array,
    cursor: Int32Array,
    limit: number
  ): number {
    const path: number[] = [];
    let u = s;
    while (u !== t) {
      const arcs = this.head[u];
      let advanced = false;
      while (cursor[u] < arcs.length) {
        const a = arcs[cursor[u]];
        const v = this.target[a];
        if (this.residual[a] > 0 && level[v] === level[u] + 1) {
          path.push(a);
          u = v;
          advanced = true;
          break;
        }
        cursor[u]++;
      }
      if (advanced) continue;
      if (path.length === 0) return 0;
      const back = path.pop()!;
      u = this.target[back ^ 1];
      cursor[u]++;
    }
    let amount = limit;
    for (const a of path) amount = Math.min(amount, this.residual[a]);
    for (const a of path) {
      this.residual[a] -= amount;
      this.residual[a ^ 1] += amount;
    }
    return amount;
  }
}
