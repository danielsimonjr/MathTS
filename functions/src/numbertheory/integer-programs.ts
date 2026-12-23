/**
 * Integer solutions of `a1*x1 + ... + ak*xk = b` and of knapsack problems (Wolfram
 * `FrobeniusSolve` and `KnapsackSolve`).
 *
 * @packageDocumentation
 */

/** The most solutions that {@link FrobeniusSolve} returns when no count is given. */
const MAX_SOLUTIONS = 1_000_000;

/**
 * All lists of non-negative integers `x` with `a1*x1 + ... + ak*xk = b`, in lexicographic order
 * (Wolfram `FrobeniusSolve`).
 *
 * @param coefficients - Positive integers
 * @param target - Integer `b`
 * @param count - At most this many solutions (default: all, up to 1,000,000)
 * @throws RangeError for coefficients that are not positive safe integers, or too many solutions
 *
 * @example
 * FrobeniusSolve([6, 9, 20], 42); // => [[1, 4, 0], [4, 2, 0], [7, 0, 0]]
 */
export function FrobeniusSolve(
  coefficients: readonly number[],
  target: number,
  count?: number
): number[][] {
  if (!Array.isArray(coefficients) || coefficients.length === 0) {
    throw new TypeError('FrobeniusSolve: the coefficients must be a list of positive integers');
  }
  if (!coefficients.every((a) => Number.isSafeInteger(a) && a > 0)) {
    throw new RangeError('FrobeniusSolve: the coefficients must be positive integers');
  }
  if (!Number.isSafeInteger(target)) {
    throw new RangeError('FrobeniusSolve: the target must be an integer');
  }
  if (count !== undefined && !(Number.isInteger(count) && count >= 0)) {
    throw new RangeError('FrobeniusSolve: the count must be a non-negative integer');
  }
  const k = coefficients.length;
  // suffix[i]: the gcd of the coefficients from i on. It cuts branches without a solution.
  const suffix = [...coefficients];
  for (let i = k - 2; i >= 0; i--) {
    let [a, b] = [suffix[i], suffix[i + 1]];
    while (b !== 0) [a, b] = [b, a % b];
    suffix[i] = a;
  }
  const out: number[][] = [];
  const limit = count ?? MAX_SOLUTIONS;
  const x = new Array<number>(k).fill(0);
  const search = (i: number, rest: number): boolean => {
    if (rest % suffix[i] !== 0) return true;
    if (i === k - 1) {
      if (out.length >= limit) {
        if (count !== undefined) return false;
        throw new RangeError(`FrobeniusSolve: more than ${MAX_SOLUTIONS} solutions; give a count`);
      }
      x[i] = rest / coefficients[i];
      out.push([...x]);
      return true;
    }
    const a = coefficients[i];
    for (let v = 0; v * a <= rest; v++) {
      x[i] = v;
      if (!search(i + 1, rest - v * a)) return false;
    }
    return true;
  };
  if (target >= 0 && limit > 0) search(0, target);
  return out;
}

/** An item: `[payoff, cost]`, or `[payoff, cost, largest count]`. */
export type KnapsackItem =
  | readonly [number, number | readonly number[]]
  | readonly [number, number | readonly number[], number];

/** The largest table (items times capacity) that dynamic programming fills. */
const MAX_TABLE = 50_000_000;

/**
 * Choose item counts with the largest total payoff whose total cost is at most the capacity
 * (Wolfram `KnapsackSolve`).
 *
 * @param items - Items `[payoff, cost]` with no limit on the count, or `[payoff, cost, max]`; a
 *   number `c` means `[c, c]`. For several constraints the cost is a list.
 * @param capacity - The largest total cost, or a list with one value per constraint
 * @returns The count of each item. Integer costs use dynamic programming, other costs
 *   branch-and-bound; both are exact.
 * @throws RangeError for a negative payoff or cost, or a free item with a payoff and no count limit
 *
 * @example
 * KnapsackSolve([[60, 10, 1], [100, 20, 1], [120, 30, 1]], 50); // => [0, 1, 1]
 */
export function KnapsackSolve(
  items: ReadonlyArray<number | KnapsackItem>,
  capacity: number | readonly number[]
): number[] {
  if (!Array.isArray(items)) throw new TypeError('KnapsackSolve: the items must be a list');
  const room = typeof capacity === 'number' ? [capacity] : [...capacity];
  if (room.length === 0 || !room.every((c) => typeof c === 'number' && !Number.isNaN(c))) {
    throw new TypeError('KnapsackSolve: the capacity must be a number or a list of numbers');
  }
  if (room.some((c) => c < 0)) throw new RangeError('KnapsackSolve: no choice fits the capacity');
  const parsed = (items as ReadonlyArray<number | KnapsackItem>).map((item, i) => {
    const [payoff, cost, max = Infinity] = typeof item === 'number' ? [item, item] : item;
    const costs = typeof cost === 'number' ? [cost] : [...cost];
    if (costs.length !== room.length) {
      throw new RangeError(`KnapsackSolve: item ${i} needs ${room.length} cost(s)`);
    }
    if (
      !(payoff >= 0) ||
      !Number.isFinite(payoff) ||
      !costs.every((c) => c >= 0 && Number.isFinite(c))
    ) {
      throw new RangeError(`KnapsackSolve: item ${i} needs a finite payoff and cost of at least 0`);
    }
    if (max !== Infinity && !(Number.isInteger(max) && max >= 0)) {
      throw new RangeError(`KnapsackSolve: the largest count of item ${i} must be an integer`);
    }
    // The capacity bounds the count.
    let most = max;
    costs.forEach((c, k) => {
      if (c > 0) most = Math.min(most, Math.floor(room[k] / c + 1e-12));
    });
    if (payoff === 0) most = 0;
    if (!Number.isFinite(most)) {
      throw new RangeError(
        `KnapsackSolve: item ${i} has no cost and no limit, so the payoff is infinite`
      );
    }
    return { payoff, costs, most };
  });
  const integer = room.length === 1 && parsed.every((p) => Number.isInteger(p.costs[0]));
  if (integer) {
    const W = Math.min(
      Math.floor(room[0]),
      parsed.reduce((s, p) => s + p.costs[0] * p.most, 0)
    );
    if ((W + 1) * parsed.length <= MAX_TABLE) return knapsackTable(parsed, W);
  }
  return knapsackSearch(parsed, room);
}

interface ParsedItem {
  readonly payoff: number;
  readonly costs: readonly number[];
  readonly most: number;
}

/** Dynamic programming over the capacity, with a sliding window for the counts. */
function knapsackTable(items: readonly ParsedItem[], W: number): number[] {
  let best = new Float64Array(W + 1);
  const taken = items.map(() => new Int32Array(W + 1));
  items.forEach(({ payoff, costs: [cost], most }, i) => {
    if (most === 0) return;
    if (cost === 0) {
      best = best.map((v) => v + most * payoff);
      taken[i].fill(most);
      return;
    }
    const next = new Float64Array(W + 1);
    for (let r = 0; r < Math.min(cost, W + 1); r++) {
      // Along w = r + q*cost: next = max over p in [q - most, q] of best[p] + (q - p)*payoff.
      const queue: number[] = [];
      let head = 0;
      const value = (p: number): number => best[r + p * cost] - p * payoff;
      for (let q = 0; r + q * cost <= W; q++) {
        while (queue.length > head && value(queue[queue.length - 1]) <= value(q)) queue.pop();
        queue.push(q);
        if (queue[head] < q - most) head++;
        next[r + q * cost] = value(queue[head]) + q * payoff;
        taken[i][r + q * cost] = q - queue[head];
      }
    }
    best = next;
  });
  const out = new Array<number>(items.length).fill(0);
  let w = W;
  for (let i = items.length - 1; i >= 0; i--) {
    out[i] = taken[i][w];
    w -= out[i] * items[i].costs[0];
  }
  return out;
}

/** Depth-first branch-and-bound with the fractional bound of each constraint. */
function knapsackSearch(items: readonly ParsedItem[], room: readonly number[]): number[] {
  const weight = (p: ParsedItem): number =>
    p.costs.reduce((s, c, k) => s + (room[k] > 0 && room[k] < Infinity ? c / room[k] : 0), 0);
  const order = items
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.most > 0)
    .sort((a, b) => b.payoff * weight(a) - a.payoff * weight(b));
  const ranked = room.map((_, k) =>
    order
      .map((p, at) => ({ at, payoff: p.payoff, cost: p.costs[k], most: p.most }))
      .sort((a, b) => b.payoff * a.cost - a.payoff * b.cost)
  );
  /** The largest payoff of the items from `start` on when fractions are allowed. */
  const bound = (start: number, left: readonly number[]): number =>
    Math.min(
      ...ranked.map((list, k) => {
        let rest = left[k];
        let sum = 0;
        for (const p of list) {
          if (p.at < start) continue;
          const q = p.cost === 0 ? p.most : Math.min(p.most, rest / p.cost);
          sum += q * p.payoff;
          rest -= q * p.cost;
          if (rest <= 0) break;
        }
        return sum;
      })
    );
  let best = -1;
  let choice = new Array<number>(items.length).fill(0);
  const x = new Array<number>(items.length).fill(0);
  const slack = room.map((c) => (Number.isFinite(c) ? 1e-12 * Math.max(1, c) : 0));
  const search = (at: number, left: number[], sum: number): void => {
    if (at === order.length) {
      if (sum > best * (1 + 1e-15)) {
        best = sum;
        choice = [...x];
      }
      return;
    }
    if (sum + bound(at, left) <= best * (1 + 1e-14)) return;
    const p = order[at];
    let most = p.most;
    p.costs.forEach((c, k) => {
      if (c > 0) most = Math.min(most, Math.floor((left[k] + slack[k]) / c));
    });
    for (let q = most; q >= 0; q--) {
      x[p.i] = q;
      search(
        at + 1,
        left.map((v, k) => v - q * p.costs[k]),
        sum + q * p.payoff
      );
    }
    x[p.i] = 0;
  };
  search(0, [...room], 0);
  return choice;
}
