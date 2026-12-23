/**
 * Translation of a problem in expressions into matrices and functions for the solvers.
 *
 * @packageDocumentation
 */

import { integerConstraint, type IntegerConstraint } from '../mathprog/integer-constraint.js';
import { SecondOrderConeConstraint, secondordercone } from '../mathprog/cone-programming.js';
import { elementLabel, nestValues, type NestedNumbers } from './array-indexing.js';
import {
  readVariableValues,
  variablesOf,
  type OptimPoint,
  type OptimizationConstraint,
  type OptimizationVariable,
} from './optim-expression.js';
import { ScalarTerm, TermEvaluator, combineTerms, type VariableCell } from './scalar-terms.js';

/** Where a compiled constraint came from. */
export interface ConstraintSource {
  /** Name of the constraint array. */
  name: string;
  /** Flat index in it. */
  index: number;
  /** Text for messages, such as `cons[1]`. */
  label: string;
  /** -1 when a `≥` constraint was turned around. */
  sign: 1 | -1;
}

/** A linear constraint row. */
export interface LinearRow {
  /** Coefficients. */
  row: number[];
  /** Right-hand side. */
  rhs: number;
  /** Source of the row. */
  source: ConstraintSource;
}

/** Column layout of the variables of a problem. */
export class VariableLayout {
  /** The variables by name, in column order. */
  readonly variables: ReadonlyMap<string, OptimizationVariable>;
  /** The elements in column order. */
  readonly cells: readonly VariableCell[];
  private readonly column = new Map<VariableCell, number>();

  /**
   * Lay out variables in alphabetical order.
   *
   * @param terms - Every term of the problem.
   */
  constructor(terms: Iterable<ScalarTerm>) {
    this.variables = variablesOf(terms);
    this.cells = [...this.variables.values()].flatMap((v) => v.cells);
    this.cells.forEach((c, j) => this.column.set(c, j));
  }

  /** Column of an element. */
  columnOf(cell: VariableCell): number {
    return this.column.get(cell)!;
  }

  /** Columns of one variable. */
  columns(name: string): number[] {
    return this.variables.get(name)?.cells.map((c) => this.columnOf(c)) ?? [];
  }

  /** Column vector of a point. */
  pack(fn: string, point: OptimPoint): number[] {
    const values = readVariableValues(fn, point, this.variables.values());
    return [...values.values()].flat();
  }

  /** Point of a column vector. */
  unpack(x: readonly number[]): Record<string, NestedNumbers> {
    let from = 0;
    const out: Record<string, NestedNumbers> = {};
    for (const [name, v] of this.variables) {
      out[name] = nestValues(v.size, x.slice(from, from + v.length));
      from += v.length;
    }
    return out;
  }

  /** Evaluator at a column vector. */
  at(x: readonly number[]): TermEvaluator {
    return new TermEvaluator((c) => x[this.columnOf(c)]);
  }

  /** Dense gradient of a term. */
  gradient(at: TermEvaluator, t: ScalarTerm): number[] {
    const g = new Array<number>(this.cells.length).fill(0);
    for (const [c, v] of at.gradient(t)) g[this.columnOf(c)] = v;
    return g;
  }

  /** Dense linear coefficients of a term. */
  coefficients(t: ScalarTerm): number[] {
    const row = new Array<number>(this.cells.length).fill(0);
    for (const [c, v] of t.linear) row[this.columnOf(c)] = v;
    return row;
  }

  /** Symmetric Hessian of the quadratic part of a term. */
  hessian(t: ScalarTerm): number[][] {
    const n = this.cells.length;
    const H = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const [a, row] of t.quadratic) {
      for (const [b, v] of row) {
        H[this.columnOf(a)][this.columnOf(b)] += v;
        H[this.columnOf(b)][this.columnOf(a)] += v;
      }
    }
    return H;
  }

  /** Bounds, and the integer constraint when a variable has another type than continuous. */
  domain(): { lb: number[]; ub: number[]; intcon: IntegerConstraint | null } {
    const lb: number[] = [];
    const ub: number[] = [];
    const groups = {
      integer: [] as number[],
      'semi-continuous': [] as number[],
      'semi-integer': [] as number[],
    };
    for (const v of this.variables.values()) {
      const { lower, upper } = v.flatBounds();
      if (v.type !== 'continuous') groups[v.type].push(...this.columns(v.name));
      lb.push(...lower);
      ub.push(...upper);
    }
    const discrete = Object.values(groups).some((g) => g.length > 0);
    return {
      lb,
      ub,
      intcon: discrete
        ? integerConstraint({
            integer: groups.integer,
            semiContinuous: groups['semi-continuous'],
            semiInteger: groups['semi-integer'],
          })
        : null,
    };
  }
}

/** Constraints of a problem, sorted by kind. */
export interface CompiledConstraints {
  /** Rows of `A x ≤ b`. */
  linear: LinearRow[];
  /** Rows of `Aeq x = beq`. */
  equalities: LinearRow[];
  /** Constraints `‖…‖ ≤ dᵀx - γ`. */
  cones: { cone: SecondOrderConeConstraint; term: ScalarTerm; source: ConstraintSource }[];
  /** Other inequalities `term ≤ 0`. */
  nonlinear: { term: ScalarTerm; source: ConstraintSource }[];
  /** Other equalities `term = 0`. */
  nonlinearEqualities: { term: ScalarTerm; source: ConstraintSource }[];
}

/** Read `w·‖args‖ + linear ≤ 0` as a cone, or return null. */
function asCone(layout: VariableLayout, t: ScalarTerm): SecondOrderConeConstraint | null {
  if (t.atoms.size !== 1 || t.quadratic.size > 0) return null;
  const [[atom, w]] = t.atoms;
  if (atom.kind !== 'norm' || w <= 0 || atom.args.some((a) => a.degree > 1)) return null;
  return secondordercone(
    atom.args.map((a) => layout.coefficients(a)),
    atom.args.map((a) => 0 - a.constant),
    layout.coefficients(t).map((v) => 0 - v / w),
    t.constant / w
  );
}

/** Sort the constraints of a problem. */
export function compileConstraints(
  fn: string,
  layout: VariableLayout,
  constraints: ReadonlyMap<string, OptimizationConstraint>
): CompiledConstraints {
  const out: CompiledConstraints = {
    linear: [],
    equalities: [],
    cones: [],
    nonlinear: [],
    nonlinearEqualities: [],
  };
  for (const [name, array] of constraints) {
    array.elements.forEach((e, index) => {
      const label = elementLabel(name, array, index);
      if (!e) throw new RangeError(`${fn}: the constraint ${label} has not been assigned`);
      const sign = e.relation === '>=' ? -1 : 1;
      const term = sign === 1 ? e.term : combineTerms([[-1, e.term]]);
      const source: ConstraintSource = { name, index, label, sign };
      const equal = e.relation === '==';
      if (term.degree <= 1) {
        const row = { row: layout.coefficients(term), rhs: 0 - term.constant, source };
        (equal ? out.equalities : out.linear).push(row);
        return;
      }
      const cone = equal ? null : asCone(layout, term);
      if (cone) out.cones.push({ cone, term, source });
      else (equal ? out.nonlinearEqualities : out.nonlinear).push({ term, source });
    });
  }
  return out;
}
