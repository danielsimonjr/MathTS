/**
 * Branch and bound for mixed-integer linear programs over the warm-started dual simplex of
 * `lp-simplex.ts`.
 *
 * @packageDocumentation
 */

import { BoundedSimplex, type RangedLinearProgram, type SimplexSolution } from './lp-simplex.js';

/**
 * Kind of a variable, with SciPy's `integrality` codes: 0 continuous, 1 integer,
 * 2 semi-continuous (0 or within its bounds), 3 semi-integer (0 or an integer within its
 * bounds).
 */
export type VariableKind = 0 | 1 | 2 | 3;

/** Limits and tolerances of {@link solveMixedInteger}. */
export interface BranchAndBoundOptions {
  /** Most nodes to solve (default `Infinity`). */
  nodeLimit?: number;
  /** Time limit in seconds (default `Infinity`). */
  timeLimit?: number;
  /** Stop when `|fun - bound| / max(1, |fun|)` is at most this value (default `0`). */
  mipRelGap?: number;
  /** Distance from an integer that counts as integral (default `1e-6`). */
  integralityTol?: number;
  /** A known feasible point; its objective prunes from the start. */
  start?: readonly number[];
}

/** Result of {@link solveMixedInteger}. */
export interface MixedIntegerSolution {
  /** Why the search ended. */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'node-limit' | 'time-limit' | 'iteration-limit';
  /** Best integral point, or `null` when none was found. */
  x: number[] | null;
  /** Objective value at `x` (`NaN` without a point). */
  fun: number;
  /** Proven lower bound on the optimal value. */
  bound: number;
  /** Nodes solved. */
  nodes: number;
}

interface Node {
  /** Lower bound inherited from the parent relaxation. */
  bound: number;
  depth: number;
  basis: number[];
  lb: Float64Array;
  ub: Float64Array;
  /** Branch that made this node, for the pseudo-costs. */
  branch: { variable: number; up: boolean; distance: number } | null;
}

/** Binary min-heap on the node bound; deeper nodes first among equals. */
class NodeQueue {
  private readonly items: Node[] = [];
  get size(): number {
    return this.items.length;
  }
  private before(a: Node, b: Node): boolean {
    return a.bound < b.bound || (a.bound === b.bound && a.depth > b.depth);
  }
  push(node: Node): void {
    const a = this.items;
    let i = a.length;
    a.push(node);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.before(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop(): Node | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0 && last) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let k = i;
        for (const c of [2 * i + 1, 2 * i + 2]) {
          if (c < a.length && this.before(a[c], a[k])) k = c;
        }
        if (k === i) break;
        [a[i], a[k]] = [a[k], a[i]];
        i = k;
      }
    }
    return top;
  }
  peek(): Node | undefined {
    return this.items[0];
  }
}

/** Largest step that divides every achievable objective difference, or 0 when unknown. */
function objectiveStep(c: readonly number[], kind: readonly VariableKind[]): number {
  let step = 0;
  for (let j = 0; j < c.length; j++) {
    if (c[j] === 0) continue;
    if ((kind[j] !== 1 && kind[j] !== 3) || !Number.isSafeInteger(c[j])) return 0;
    let a = Math.abs(c[j]);
    while (a > 0) [step, a] = [a, step % a];
  }
  return step;
}

/**
 * Divide out the common factor of rows with integer coefficients on integer variables only, and
 * round their limits. `2x + 2y ≤ 5` becomes `2x + 2y ≤ 4`, which settles parity conflicts that
 * branching on unbounded variables never ends.
 *
 * @returns The program with tighter limits, or null when a row has no integral value.
 */
function tightenIntegerRows(
  lp: RangedLinearProgram,
  kind: readonly VariableKind[]
): RangedLinearProgram | null {
  const rowLo = Array.from(lp.rowLo);
  const rowHi = Array.from(lp.rowHi);
  let changed = false;
  for (let i = 0; i < lp.A.length; i++) {
    const pure = lp.A[i].every((a, j) => a === 0 || (kind[j] % 2 === 1 && Number.isSafeInteger(a)));
    let g = 0;
    for (let j = 0; pure && j < kind.length && g !== 1; j++) {
      let a = Math.abs(lp.A[i][j]);
      while (a !== 0) [g, a] = [a, g % a];
    }
    if (g === 0) continue;
    const lo = Math.ceil(rowLo[i] / g - 1e-9) * g;
    const hi = Math.floor(rowHi[i] / g + 1e-9) * g;
    if (lo > hi) return null;
    if (lo > rowLo[i] || hi < rowHi[i]) {
      rowLo[i] = Math.max(lo, rowLo[i]);
      rowHi[i] = Math.min(hi, rowHi[i]);
      changed = true;
    }
  }
  return changed ? { ...lp, rowLo, rowHi } : lp;
}

/**
 * Minimize a linear objective over ranged rows with integer, semi-continuous and
 * semi-integer variables.
 *
 * The search dives on the better child of each node and continues at the open node with the
 * lowest bound. Branching uses pseudo-costs, started from the fractional part. The result is
 * proven optimal unless a limit stops the search.
 *
 * @param input - The linear relaxation, with the real bounds of every variable.
 * @param kind - Kind of each variable.
 * @param opts - Limits and tolerances.
 * @returns Best point, proven bound and node count.
 */
export function solveMixedInteger(
  input: RangedLinearProgram,
  kind: readonly VariableKind[],
  opts: BranchAndBoundOptions = {}
): MixedIntegerSolution {
  const tight = tightenIntegerRows(input, kind);
  if (!tight) return { status: 'infeasible', x: null, fun: NaN, bound: Infinity, nodes: 0 };
  const lp: RangedLinearProgram = tight;
  const n = lp.c.length;
  const tol = opts.integralityTol ?? 1e-6;
  const relGap = opts.mipRelGap ?? 0;
  const nodeLimit = opts.nodeLimit ?? Infinity;
  const deadline = opts.timeLimit === undefined ? Infinity : Date.now() + 1000 * opts.timeLimit;
  const isInt = (j: number): boolean => kind[j] === 1 || kind[j] === 3;
  const isSemi = (j: number): boolean => kind[j] === 2 || kind[j] === 3;

  const lb0 = Float64Array.from(lp.lb);
  const ub0 = Float64Array.from(lp.ub);
  for (let j = 0; j < n; j++) {
    if (isInt(j)) {
      lb0[j] = Math.ceil(lb0[j] - tol) + 0;
      ub0[j] = Math.floor(ub0[j] + tol) + 0;
    }
  }
  const semiLo = lb0.slice();
  const semiHi = ub0.slice();
  for (let j = 0; j < n; j++) {
    // The relaxation of a semi variable is the hull of 0 and its range.
    if (!isSemi(j)) continue;
    if (semiLo[j] > semiHi[j]) {
      lb0[j] = 0;
      ub0[j] = 0;
    } else {
      lb0[j] = Math.min(0, semiLo[j]);
      ub0[j] = Math.max(0, semiHi[j]);
    }
  }

  let best: number[] | null = null;
  let bestFun = Infinity;
  const step = objectiveStep(lp.c, kind);
  /** A node at or above this value cannot improve the incumbent enough. */
  const cutoff = (): number => {
    if (bestFun === Infinity) return Infinity;
    const slack = Math.max(
      1e-9 * Math.max(1, Math.abs(bestFun)),
      relGap * Math.max(1, Math.abs(bestFun))
    );
    return step > 0 ? Math.min(bestFun - slack, bestFun - step + 1e-6 * step) : bestFun - slack;
  };

  const rowsHold = (x: readonly number[]): boolean =>
    lp.A.every((row, i) => {
      let s = 0;
      let size = 1;
      for (let j = 0; j < n; j++) {
        s += row[j] * x[j];
        size = Math.max(size, Math.abs(row[j] * x[j]));
      }
      return s >= lp.rowLo[i] - 1e-9 * size && s <= lp.rowHi[i] + 1e-9 * size;
    });
  const inDomain = (x: readonly number[], j: number): boolean => {
    if (isSemi(j) && Math.abs(x[j]) <= tol) return true;
    if (x[j] < semiLo[j] - 1e-9 || x[j] > semiHi[j] + 1e-9) return false;
    return !isInt(j) || Math.abs(x[j] - Math.round(x[j])) <= tol;
  };
  const accept = (x: number[]): void => {
    let fun = 0;
    for (let j = 0; j < n; j++) fun += lp.c[j] * x[j];
    if (fun < bestFun) {
      bestFun = fun;
      best = x;
    }
  };
  if (opts.start) {
    const x0 = Array.from(opts.start, (v, j) => (isInt(j) ? Math.round(v) : v));
    if (x0.every((_, j) => inDomain(x0, j)) && rowsHold(x0)) accept(x0);
  }

  const simplex = new BoundedSimplex(lp);
  const solveAt = (node: Pick<Node, 'lb' | 'ub' | 'basis'>): SimplexSolution => {
    for (let j = 0; j < n; j++) simplex.setVariableBounds(j, node.lb[j], node.ub[j]);
    if (!simplex.hasBasis(node.basis)) simplex.setBasis(node.basis);
    return simplex.solve();
  };

  /**
   * Snap the integers of a relaxation point and re-solve for the continuous variables, so an
   * accepted point is exactly integral.
   */
  const snap = (x: readonly number[], lb: Float64Array, ub: Float64Array): boolean => {
    const point = x.map((v, j) => (isInt(j) ? Math.round(v) + 0 : v));
    if (point.some((_, j) => isInt(j) && !inDomain(point, j))) return false;
    const semiOff = point.map((v, j) => isSemi(j) && Math.abs(v) <= tol);
    if (point.every((_, j) => isInt(j)) || point.every((v, j) => v === x[j] && !semiOff[j])) {
      if (!point.every((_, j) => inDomain(point, j)) || !rowsHold(point)) return false;
      accept(point);
      return true;
    }
    const lo = lb.slice();
    const hi = ub.slice();
    for (let j = 0; j < n; j++) {
      if (semiOff[j]) lo[j] = hi[j] = 0;
      else if (isInt(j)) lo[j] = hi[j] = point[j];
      else if (isSemi(j)) {
        lo[j] = semiLo[j];
        hi[j] = semiHi[j];
      }
    }
    const r = solveAt({ lb: lo, ub: hi, basis: simplex.getBasis() });
    if (r.status !== 'optimal') return false;
    accept(r.x.map((v, j) => (isInt(j) ? Math.round(v) + 0 : v)));
    return true;
  };

  // Pseudo-costs: average objective gain per unit of rounding distance.
  const gain = [new Float64Array(n), new Float64Array(n)];
  const seen = [new Int32Array(n), new Int32Array(n)];
  let globalGain = 0;
  let globalSeen = 0;
  const pseudo = (dir: 0 | 1, j: number): number =>
    seen[dir][j] > 0 ? gain[dir][j] / seen[dir][j] : globalSeen > 0 ? globalGain / globalSeen : 1;

  const queue = new NodeQueue();
  let current: Node | undefined = {
    bound: -Infinity,
    depth: 0,
    basis: simplex.getBasis(),
    lb: lb0,
    ub: ub0,
    branch: null,
  };
  let nodes = 0;
  let status: MixedIntegerSolution['status'] = 'optimal';
  while (current) {
    if (current.bound >= cutoff()) {
      current = queue.pop();
      continue;
    }
    if (nodes >= nodeLimit || Date.now() > deadline) {
      status = nodes >= nodeLimit ? 'node-limit' : 'time-limit';
      queue.push(current);
      break;
    }
    nodes++;
    const node: Node = current;
    current = undefined;
    const r = solveAt(node);
    if (r.status === 'unbounded') {
      // Rational data: an unbounded relaxation means that the program is unbounded or infeasible.
      const feasible = best !== null || findFeasible();
      return {
        status: feasible ? 'unbounded' : 'infeasible',
        x: null,
        fun: NaN,
        bound: feasible ? -Infinity : Infinity,
        nodes,
      };
    }
    if (r.status === 'iteration-limit') {
      status = 'iteration-limit';
      queue.push(node);
      break;
    }
    if (r.status === 'optimal' && node.branch && node.bound > -Infinity) {
      const { variable, up, distance } = node.branch;
      const g = Math.max(0, r.fun - node.bound) / distance;
      gain[up ? 1 : 0][variable] += g;
      seen[up ? 1 : 0][variable]++;
      globalGain += g;
      globalSeen++;
    }
    if (r.status === 'optimal' && r.fun < cutoff()) {
      const { lb, ub } = node;
      // Branching variable with the best product of estimated gains.
      let pick = -1;
      let score = -1;
      for (let j = 0; j < n; j++) {
        if (inDomain(r.x, j)) continue;
        let down: number;
        let up: number;
        if (isSemi(j) && r.x[j] > 0 ? r.x[j] < semiLo[j] : isSemi(j) && r.x[j] > semiHi[j]) {
          down = Math.abs(r.x[j]);
          up = Math.min(Math.abs(semiLo[j] - r.x[j]), Math.abs(r.x[j] - semiHi[j]));
        } else {
          down = r.x[j] - Math.floor(r.x[j]);
          up = 1 - down;
        }
        const s =
          Math.max(pseudo(0, j) * down, 1e-8) * Math.max(pseudo(1, j) * up, 1e-8) +
          1e-12 * Math.min(down, up);
        if (s > score) {
          score = s;
          pick = j;
        }
      }
      const basis = simplex.getBasis();
      if (pick < 0) {
        if (!snap(r.x, lb, ub)) {
          // Rounding inside the tolerance broke a row: split on the least integral variable.
          pick = r.x.reduce(
            (k, v, j) =>
              isInt(j) &&
              ub[j] > lb[j] &&
              (k < 0 || Math.abs(v - Math.round(v)) > Math.abs(r.x[k] - Math.round(r.x[k])))
                ? j
                : k,
            -1
          );
        }
      } else if (nodes === 1 || nodes % 32 === 0) {
        // Cheap rounding heuristic.
        snap(r.x, lb, ub);
      }
      if (pick >= 0) {
        const v = r.x[pick];
        const make = (lo: number, hi: number, up: boolean, distance: number): Node | null => {
          if (lo > hi) return null;
          const l = lb.slice();
          const h = ub.slice();
          l[pick] = lo;
          h[pick] = hi;
          return {
            bound: r.fun,
            depth: node.depth + 1,
            basis,
            lb: l,
            ub: h,
            branch: { variable: pick, up, distance: Math.max(distance, 1e-9) },
          };
        };
        const inRange = v >= semiLo[pick] - 1e-9 && v <= semiHi[pick] + 1e-9;
        const children: (Node | null)[] =
          isSemi(pick) && !inRange
            ? [
                make(0, 0, false, Math.abs(v)),
                make(
                  Math.max(lb[pick], semiLo[pick]),
                  Math.min(ub[pick], semiHi[pick]),
                  true,
                  Math.max(semiLo[pick] - v, v - semiHi[pick])
                ),
              ]
            : [
                make(lb[pick], Math.floor(v), false, v - Math.floor(v)),
                make(Math.floor(v) + 1, ub[pick], true, Math.floor(v) + 1 - v),
              ];
        const estimate = (c: Node): number =>
          pseudo(c.branch!.up ? 1 : 0, pick) * c.branch!.distance;
        const live = children
          .filter((c): c is Node => c !== null)
          .sort((a, b) => estimate(a) - estimate(b));
        current = live[0];
        if (live[1]) queue.push(live[1]);
      }
    }
    if (!current) current = queue.pop();
    if (relGap > 0 && best !== null && current && current.bound >= cutoff()) current = queue.pop();
  }

  const found: number[] | null = best;
  const open = queue.peek()?.bound ?? Infinity;
  if (status === 'optimal') {
    if (found === null) return { status: 'infeasible', x: null, fun: NaN, bound: Infinity, nodes };
    return {
      status,
      x: found,
      fun: bestFun,
      bound: relGap > 0 ? bestFun - relGap * Math.max(1, Math.abs(bestFun)) : bestFun,
      nodes,
    };
  }
  return {
    status,
    x: found,
    fun: found === null ? NaN : bestFun,
    bound: Math.min(open, bestFun),
    nodes,
  };

  /** Whether the program with a zero objective has a feasible point. */
  function findFeasible(): boolean {
    const zero = { ...lp, c: new Array<number>(n).fill(0) };
    const r = solveMixedInteger(zero, kind, {
      integralityTol: tol,
      nodeLimit: Math.min(nodeLimit, 20000),
      ...(opts.timeLimit === undefined ? {} : { timeLimit: opts.timeLimit }),
    });
    return r.x !== null;
  }
}
