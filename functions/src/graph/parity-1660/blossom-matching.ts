/**
 * Maximum-weight matching in a general graph by Edmonds' blossom algorithm with dual variables,
 * in O(n^3) time and O(n^2) memory (Galil 1986). Used by the independent edge set, the edge cover
 * and the postman tour of #1660.
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../shared/limits.js';

/**
 * Matching with the largest total weight.
 *
 * Vertices are `0..n - 1`. Internally they are `1..n`, blossoms are `n + 1..2n`, and 0 means
 * "none". The slack of an edge is `dual(u) + dual(v) - 2 * weight(u, v)`; an edge is tight when
 * its slack is 0. For non-integer weights "0" means "within a rounding tolerance".
 */
class WeightedBlossom {
  private readonly size: number;
  private readonly eps: number;
  /** End vertices of the best edge between two (possibly contracted) vertices, and its weight. */
  private readonly tail: Int32Array;
  private readonly tip: Int32Array;
  private readonly weight: Float64Array;
  private readonly dual: Float64Array;
  private readonly mate: Int32Array;
  private readonly slackOf: Int32Array;
  /** Outermost blossom of each vertex or blossom; 0 for an unused blossom. */
  private readonly outer: Int32Array;
  private readonly parent: Int32Array;
  /** `inside[b * size + v]`: the child of blossom `b` that holds vertex `v`, or 0. */
  private readonly inside: Int32Array;
  /** Search label: 0 for even (S), 1 for odd (T), -1 for unlabelled. */
  private readonly label: Int8Array;
  private readonly mark: Int32Array;
  private readonly children: number[][];
  private queue: number[] = [];
  private count: number;
  private stamp = 0;

  constructor(
    private readonly n: number,
    weights: readonly Float64Array[]
  ) {
    const size = 2 * n + 1;
    this.size = size;
    assertAllocSize('maximumWeightMatching', [size, size]);
    this.tail = new Int32Array(size * size);
    this.tip = new Int32Array(size * size);
    this.weight = new Float64Array(size * size);
    this.dual = new Float64Array(size);
    this.mate = new Int32Array(size);
    this.slackOf = new Int32Array(size);
    this.outer = new Int32Array(size);
    this.parent = new Int32Array(size);
    this.inside = new Int32Array(size * size);
    this.label = new Int8Array(size);
    this.mark = new Int32Array(size);
    this.children = Array.from({ length: size }, () => []);
    this.count = n;
    let largest = 0;
    let integral = true;
    for (let u = 1; u <= n; u++) {
      this.outer[u] = u;
      this.inside[u * size + u] = u;
      for (let v = 1; v <= n; v++) {
        const w = u === v ? 0 : weights[u - 1][v - 1];
        this.tail[u * size + v] = u;
        this.tip[u * size + v] = v;
        this.weight[u * size + v] = w;
        largest = Math.max(largest, w);
        integral &&= Number.isInteger(w);
      }
    }
    this.dual.fill(largest, 1, n + 1);
    this.eps = integral ? 0 : largest * 1e-12;
  }

  /** Mate of each vertex, or -1. */
  solve(): number[] {
    while (this.findAugmentation());
    return Array.from({ length: this.n }, (_, v) => this.mate[v + 1] - 1);
  }

  private slack(e: number): number {
    const u = this.tail[e];
    const v = this.tip[e];
    return this.dual[u] + this.dual[v] - 2 * this.weight[u * this.size + v];
  }

  private tight(e: number): boolean {
    return this.slack(e) <= this.eps;
  }

  private updateSlack(u: number, x: number): void {
    const s = this.slackOf[x];
    if (s === 0 || this.slack(u * this.size + x) < this.slack(s * this.size + x)) {
      this.slackOf[x] = u;
    }
  }

  private setSlack(x: number): void {
    this.slackOf[x] = 0;
    for (let u = 1; u <= this.n; u++) {
      if (
        this.weight[u * this.size + x] > 0 &&
        this.outer[u] !== x &&
        this.label[this.outer[u]] === 0
      ) {
        this.updateSlack(u, x);
      }
    }
  }

  private enqueue(x: number): void {
    if (x <= this.n) this.queue.push(x);
    else for (const c of this.children[x]) this.enqueue(c);
  }

  private setOuter(x: number, b: number): void {
    this.outer[x] = b;
    if (x > this.n) for (const c of this.children[x]) this.setOuter(c, b);
  }

  /** Position of child `c` in blossom `b`, after orienting the cycle so that it is even. */
  private evenPosition(b: number, c: number): number {
    const kids = this.children[b];
    const pos = kids.indexOf(c);
    if (pos % 2 === 0) return pos;
    this.children[b] = [kids[0], ...kids.slice(1).reverse()];
    return kids.length - pos;
  }

  private setMate(u: number, v: number): void {
    const e = u * this.size + v;
    this.mate[u] = this.tip[e];
    if (u <= this.n) return;
    const child = this.inside[u * this.size + this.tail[e]];
    const pos = this.evenPosition(u, child);
    const kids = this.children[u];
    for (let i = 0; i < pos; i++) this.setMate(kids[i], kids[i ^ 1]);
    this.setMate(child, v);
    this.children[u] = [...kids.slice(pos), ...kids.slice(0, pos)];
  }

  private augment(start: number, end: number): void {
    let u = start;
    let v = end;
    for (;;) {
      const next = this.outer[this.mate[u]];
      this.setMate(u, v);
      if (next === 0) return;
      this.setMate(next, this.outer[this.parent[next]]);
      u = this.outer[this.parent[next]];
      v = next;
    }
  }

  /** Lowest common ancestor of two even vertices in the search forest, or 0. */
  private commonAncestor(a: number, b: number): number {
    const t = ++this.stamp;
    let u = a;
    let v = b;
    while (u !== 0 || v !== 0) {
      if (u !== 0) {
        if (this.mark[u] === t) return u;
        this.mark[u] = t;
        u = this.outer[this.mate[u]];
        if (u !== 0) u = this.outer[this.parent[u]];
      }
      [u, v] = [v, u];
    }
    return 0;
  }

  private addBlossom(u: number, top: number, v: number): void {
    const { size, n } = this;
    let b = n + 1;
    while (b <= this.count && this.outer[b] !== 0) b++;
    if (b > this.count) this.count = b;
    this.dual[b] = 0;
    this.label[b] = 0;
    this.mate[b] = this.mate[top];
    const kids = [top];
    const climb = (from: number): void => {
      for (let x = from; x !== top;) {
        const y = this.outer[this.mate[x]];
        kids.push(x, y);
        this.enqueue(y);
        x = this.outer[this.parent[y]];
      }
    };
    climb(u);
    kids.push(...kids.splice(1).reverse());
    climb(v);
    this.children[b] = kids;
    this.setOuter(b, b);
    for (let x = 1; x <= this.count; x++) {
      this.weight[b * size + x] = 0;
      this.weight[x * size + b] = 0;
    }
    for (let x = 1; x <= n; x++) this.inside[b * size + x] = 0;
    for (const c of kids) {
      for (let x = 1; x <= this.count; x++) {
        const bx = b * size + x;
        const cx = c * size + x;
        if (this.weight[cx] > 0 && (this.weight[bx] === 0 || this.slack(cx) < this.slack(bx))) {
          this.copyEdge(cx, bx);
          this.copyEdge(x * size + c, x * size + b);
        }
      }
      for (let x = 1; x <= n; x++) {
        if (this.inside[c * size + x] !== 0) this.inside[b * size + x] = c;
      }
    }
    this.setSlack(b);
  }

  private copyEdge(from: number, to: number): void {
    this.tail[to] = this.tail[from];
    this.tip[to] = this.tip[from];
    this.weight[to] = this.weight[from];
  }

  private expandBlossom(b: number): void {
    const { size } = this;
    for (const c of this.children[b]) this.setOuter(c, c);
    const child = this.inside[b * size + this.tail[b * size + this.parent[b]]];
    const pos = this.evenPosition(b, child);
    const kids = this.children[b];
    for (let i = 0; i < pos; i += 2) {
      const odd = kids[i];
      const even = kids[i + 1];
      this.parent[odd] = this.tail[even * size + odd];
      this.label[odd] = 1;
      this.label[even] = 0;
      this.slackOf[odd] = 0;
      this.setSlack(even);
      this.enqueue(even);
    }
    this.label[child] = 1;
    this.parent[child] = this.parent[b];
    for (let i = pos + 1; i < kids.length; i++) {
      this.label[kids[i]] = -1;
      this.setSlack(kids[i]);
    }
    this.outer[b] = 0;
  }

  /** Handle a tight edge out of the search forest; `true` when it completes an augmentation. */
  private useTightEdge(e: number): boolean {
    const u = this.outer[this.tail[e]];
    const v = this.outer[this.tip[e]];
    if (this.label[v] === -1) {
      this.parent[v] = this.tail[e];
      this.label[v] = 1;
      const next = this.outer[this.mate[v]];
      this.slackOf[v] = 0;
      this.slackOf[next] = 0;
      this.label[next] = 0;
      this.enqueue(next);
    } else if (this.label[v] === 0) {
      const top = this.commonAncestor(u, v);
      if (top === 0) {
        this.augment(u, v);
        this.augment(v, u);
        return true;
      }
      this.addBlossom(u, top, v);
    }
    return false;
  }

  private findAugmentation(): boolean {
    const { n, size } = this;
    this.label.fill(-1);
    this.slackOf.fill(0);
    this.queue = [];
    for (let x = 1; x <= this.count; x++) {
      if (this.outer[x] === x && this.mate[x] === 0) {
        this.parent[x] = 0;
        this.label[x] = 0;
        this.enqueue(x);
      }
    }
    if (this.queue.length === 0) return false;
    for (;;) {
      for (let h = 0; h < this.queue.length; h++) {
        const u = this.queue[h];
        if (this.label[this.outer[u]] === 1) continue;
        for (let v = 1; v <= n; v++) {
          const e = u * size + v;
          if (this.weight[e] <= 0 || this.outer[u] === this.outer[v]) continue;
          if (this.tight(e)) {
            if (this.useTightEdge(e)) return true;
          } else {
            this.updateSlack(u, this.outer[v]);
          }
        }
      }
      let delta = Infinity;
      for (let b = n + 1; b <= this.count; b++) {
        if (this.outer[b] === b && this.label[b] === 1) delta = Math.min(delta, this.dual[b] / 2);
      }
      for (let x = 1; x <= this.count; x++) {
        if (this.outer[x] !== x || this.slackOf[x] === 0) continue;
        const s = this.slack(this.slackOf[x] * size + x);
        if (this.label[x] === -1) delta = Math.min(delta, s);
        else if (this.label[x] === 0) delta = Math.min(delta, s / 2);
      }
      for (let u = 1; u <= n; u++) {
        const side = this.label[this.outer[u]];
        if (side === 0) {
          // The dual of a free vertex reaches 0: no augmentation can add weight.
          if (this.dual[u] <= delta + this.eps) return false;
          this.dual[u] -= delta;
        } else if (side === 1) {
          this.dual[u] += delta;
        }
      }
      for (let b = n + 1; b <= this.count; b++) {
        if (this.outer[b] !== b) continue;
        if (this.label[b] === 0) this.dual[b] += 2 * delta;
        else if (this.label[b] === 1) this.dual[b] -= 2 * delta;
      }
      this.queue = [];
      for (let x = 1; x <= this.count; x++) {
        const s = this.slackOf[x];
        if (this.outer[x] === x && s !== 0 && this.outer[s] !== x && this.tight(s * size + x)) {
          if (this.useTightEdge(s * size + x)) return true;
        }
      }
      for (let b = n + 1; b <= this.count; b++) {
        if (this.outer[b] === b && this.label[b] === 1 && this.dual[b] <= this.eps) {
          this.expandBlossom(b);
        }
      }
    }
  }
}

/** A weighted edge `[u, v, weight]` with `u !== v`. */
export type WeightedPair = readonly [number, number, number];

/**
 * Maximum-weight matching of `n` vertices. Of parallel edges the heaviest counts.
 *
 * @param n - Number of vertices
 * @param edges - Edges with finite weights
 * @param maxCardinality - `true` maximizes the number of edges first and their weight second;
 *   `false` maximizes the weight, so an edge with weight 0 or less is never used
 * @returns Mate of each vertex, or -1
 */
export function maximumWeightMatching(
  n: number,
  edges: readonly WeightedPair[],
  maxCardinality: boolean
): number[] {
  if (n === 0 || edges.length === 0) return new Array<number>(n).fill(-1);
  let low = Infinity;
  let high = -Infinity;
  for (const [, , w] of edges) {
    low = Math.min(low, w);
    high = Math.max(high, w);
  }
  // With this shift one more edge always outweighs any change of the original weights.
  const shift = maxCardinality ? 1 + Math.floor(n / 2) * (high - low) + (high - low) - low : 0;
  const weights = Array.from({ length: n }, () => new Float64Array(n));
  for (const [u, v, w] of edges) {
    const shifted = w + shift;
    if (u !== v && shifted > weights[u][v]) {
      weights[u][v] = shifted;
      weights[v][u] = shifted;
    }
  }
  return new WeightedBlossom(n, weights).solve();
}
