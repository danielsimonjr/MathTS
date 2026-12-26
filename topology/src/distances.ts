import type { PersistenceBar } from './persistence.js';

type Diagram = readonly PersistenceBar[];

/** Augment each diagram with diagonal placeholders for every bar in the other. */
function diagramCosts(a: Diagram, b: Diagram): number[][] {
  const size = a.length + b.length;
  if (size > 128) throw new RangeError('At most 128 bars combined');
  for (const { birth, death, dimension } of [...a, ...b])
    if (
      !Number.isSafeInteger(dimension) ||
      dimension < 0 ||
      !Number.isFinite(birth) ||
      !(death > birth)
    )
      throw new RangeError('Expected positive-length bars and nonnegative dimensions');
  const diagonal = (x: PersistenceBar) => x.death / 2 - x.birth / 2;
  return Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => {
      const x = a[i],
        y = b[j];
      if (!x) return y ? diagonal(y) : 0;
      if (!y) return diagonal(x);
      if (x.dimension !== y.dimension) return Infinity;
      return Math.max(
        Math.abs(x.birth - y.birth),
        x.death === y.death ? 0 : Math.abs(x.death - y.death)
      );
    })
  );
}

/** Binary search at the finite critical values with augmenting-path matching. */
function smallestThreshold(costs: number[][]): number {
  const values = [...new Set(costs.flat().filter(Number.isFinite))].sort((x, y) => x - y);
  let lo = 0,
    hi = values.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const owners = costs.map(() => -1);
    function match(i: number, seen: Set<number>): boolean {
      for (let j = 0; j < owners.length; j++) {
        if (costs[i][j] > values[mid] || seen.has(j)) continue;
        seen.add(j);
        if (owners[j] < 0 || match(owners[j], seen)) {
          owners[j] = i;
          return true;
        }
      }
      return false;
    }
    if (costs.every((_, i) => match(i, new Set()))) hi = mid;
    else lo = mid + 1;
  }
  return values[lo] ?? Infinity;
}

/** Bottleneck distance with the max norm. Essential bars can only pair within their degree. */
export function diagramBottleneckDistance(a: Diagram, b: Diagram): number {
  const costs = diagramCosts(a, b);
  return costs.length ? smallestThreshold(costs) : 0;
}

/** Minimum sum of costs by the Hungarian algorithm, with one-based row and column labels. */
function assignmentSum(costs: number[][]): number {
  const n = costs.length;
  const u = Array<number>(n + 1).fill(0),
    v = [...u],
    predecessor = [...u],
    owner = [...u];
  for (let i = 1; i <= n; i++) {
    owner[0] = i;
    let j = 0;
    const slack = Array<number>(n + 1).fill(Infinity);
    const visited = Array<boolean>(n + 1).fill(false);
    do {
      visited[j] = true;
      const row = owner[j];
      let delta = Infinity,
        next = 0;
      for (let k = 1; k <= n; k++)
        if (!visited[k]) {
          const current = costs[row - 1][k - 1] - u[row] - v[k];
          if (current < slack[k]) {
            slack[k] = current;
            predecessor[k] = j;
          }
          if (slack[k] < delta) {
            delta = slack[k];
            next = k;
          }
        }
      for (let k = 0; k <= n; k++) {
        if (visited[k]) {
          u[owner[k]] += delta;
          v[k] -= delta;
        } else slack[k] -= delta;
      }
      j = next;
    } while (owner[j]);
    do {
      owner[j] = owner[predecessor[j]];
      j = predecessor[j];
    } while (j);
  }
  return owner.slice(1).reduce((s, i, j) => s + costs[i - 1][j], 0);
}

/** Wasserstein distance of order 1 through 16, with max-norm pair costs and diagonal matching. */
export function diagramWassersteinDistance(a: Diagram, b: Diagram, order = 2): number {
  if (!(order >= 1 && order <= 16)) throw new RangeError('Expected a Wasserstein order in [1,16]');
  const costs = diagramCosts(a, b);
  if (!costs.length) return 0;
  const scale = smallestThreshold(costs);
  if (!scale || !Number.isFinite(scale)) return scale;
  // The bottleneck-optimal assignment has normalized sum at most n.
  // More expensive edges can be capped strictly above that bound.
  const powers = costs.map((row) =>
    row.map((x) => Math.min(costs.length + 1, (x / scale) ** order))
  );
  return scale * assignmentSum(powers) ** (1 / order);
}
