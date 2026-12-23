/**
 * Irreducible infeasible subsets of linear and mixed-integer linear constraints.
 *
 * @packageDocumentation
 */

import { solveMixedInteger, type VariableKind } from './branch-and-bound.js';
import { BoundedSimplex, type RangedLinearProgram } from './lp-simplex.js';
import type { DenseLinearConstraints } from './program-inputs.js';

/** Group of an infeasible member: a constraint row or a variable bound. */
export type InfeasibleGroup = 'ineqlin' | 'eqlin' | 'lower' | 'upper';

/** One constraint or bound of an {@link InfeasibleSubset}. */
export interface InfeasibleMember {
  /** Which set of constraints it belongs to. */
  group: InfeasibleGroup;
  /** Zero-based index in that set: the row, or the variable of a bound. */
  index: number;
  /** Name in the optimization problem, such as `'cons1'` or `'x[2]'`. */
  name: string;
}

/**
 * An irreducible infeasible subset: its constraints contradict each other, and after removing
 * any one of them the rest has a solution. `findiis` returns this object.
 */
export class InfeasibleSubset {
  /** The contradicting constraints and bounds; empty for a feasible problem. */
  readonly members: readonly InfeasibleMember[];
  /** Whether the whole problem is infeasible. */
  readonly infeasible: boolean;
  /**
   * Whether every member is proven necessary. False only for integer programs in which the
   * search for a point without some member reached its node limit; that member stays.
   */
  readonly irreducible: boolean;

  /**
   * Create the object.
   *
   * @param infeasible - Whether the problem is infeasible.
   * @param members - The subset.
   * @param irreducible - Whether every member is proven necessary.
   */
  constructor(infeasible: boolean, members: readonly InfeasibleMember[], irreducible = true) {
    this.infeasible = infeasible;
    this.irreducible = irreducible;
    this.members = members.map((m) => ({ ...m }));
  }

  /** Sorted indices of the members of one group. */
  indices(group: InfeasibleGroup): number[] {
    return this.members.filter((m) => m.group === group).map((m) => m.index);
  }

  /** One line per member. */
  toString(): string {
    if (!this.infeasible) return 'The constraints are feasible.';
    return [
      `Irreducible infeasible subset with ${this.members.length} members:`,
      ...this.members.map((m) => `  ${m.group}: ${m.name}`),
    ].join('\n');
  }
}

/** Nodes for one feasibility test; without bounds an integer search need not end. */
const NODE_LIMIT = 2000;

/**
 * Find an irreducible infeasible subset with a deletion filter: members leave the set as long
 * as the rest stays infeasible. For a linear program the filter starts from the support of a
 * Farkas certificate.
 *
 * @param n - Number of variables.
 * @param cons - Linear constraints and bounds.
 * @param integers - Indices of integer variables. Integrality itself is never removed.
 * @param nameOf - Names the members.
 * @returns The subset.
 */
export function infeasibleSubset(
  n: number,
  cons: DenseLinearConstraints,
  integers: readonly number[],
  nameOf: (group: InfeasibleGroup, index: number) => string
): InfeasibleSubset {
  const kind = Array.from({ length: n }, (_, j): VariableKind => (integers.includes(j) ? 1 : 0));
  const member = (group: InfeasibleGroup, index: number): InfeasibleMember => ({
    group,
    index,
    name: nameOf(group, index),
  });
  const all: InfeasibleMember[] = [
    ...cons.Aeq.map((_, i) => member('eqlin', i)),
    ...cons.A.flatMap((_, i) => (cons.b[i] === Infinity ? [] : [member('ineqlin', i)])),
    ...cons.lb.flatMap((v, j) => (v === -Infinity ? [] : [member('lower', j)])),
    ...cons.ub.flatMap((v, j) => (v === Infinity ? [] : [member('upper', j)])),
  ];
  const program = (keep: ReadonlySet<InfeasibleMember>): RangedLinearProgram => {
    const lp = {
      c: new Array<number>(n).fill(0),
      A: [...cons.A, ...cons.Aeq],
      rowLo: [...cons.A, ...cons.Aeq].map(() => -Infinity),
      rowHi: [...cons.A, ...cons.Aeq].map(() => Infinity),
      lb: new Array<number>(n).fill(-Infinity),
      ub: new Array<number>(n).fill(Infinity),
    };
    const m = cons.A.length;
    for (const { group, index } of keep) {
      if (group === 'ineqlin') lp.rowHi[index] = cons.b[index];
      else if (group === 'eqlin') lp.rowLo[m + index] = lp.rowHi[m + index] = cons.beq[index];
      else if (group === 'lower') lp.lb[index] = cons.lb[index];
      else lp.ub[index] = cons.ub[index];
    }
    return lp;
  };
  /** The infeasible certificate support, or null when the set has a solution. */
  const contradiction = (set: ReadonlySet<InfeasibleMember>): Set<InfeasibleMember> | null => {
    const lp = program(set);
    const solver = new BoundedSimplex(lp);
    const { status } = solver.solve();
    if (status === 'iteration-limit') {
      throw new RangeError('findiis: the simplex pivot limit was reached');
    }
    if (status === 'infeasible') {
      const f = solver.farkas;
      if (!f) return new Set(set);
      const m = cons.A.length;
      const support = new Set(
        [...set].filter(({ group, index }) => {
          const k = group === 'ineqlin' ? n + index : group === 'eqlin' ? n + m + index : index;
          return Math.abs(f[k]) > 1e-9;
        })
      );
      // Rounding can drop a small multiplier; keep the full set then.
      if (support.size === set.size) return support;
      return new BoundedSimplex(program(support)).solve().status === 'infeasible'
        ? support
        : new Set(set);
    }
    if (integers.length === 0) return null;
    const mip = solveMixedInteger(lp, kind, { nodeLimit: NODE_LIMIT });
    if (mip.status === 'infeasible') return new Set(set);
    if (mip.x === null) undecided++;
    return null;
  };
  let undecided = 0;
  const first = contradiction(new Set(all));
  if (first === null) {
    if (undecided > 0) {
      throw new RangeError(`findiis: no answer within ${NODE_LIMIT} branch-and-bound nodes`);
    }
    return new InfeasibleSubset(false, []);
  }
  let current: Set<InfeasibleMember> = first;
  for (const m of all) {
    if (!current.has(m)) continue;
    const rest = new Set(current);
    rest.delete(m);
    const smaller = contradiction(rest);
    if (smaller) current = smaller;
  }
  return new InfeasibleSubset(
    true,
    all.filter((m) => current.has(m)),
    undecided === 0
  );
}
