/**
 * Cylindrical algebraic decompositions of polynomial systems over the real numbers.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import {
  SxDomainError,
  type Sx,
  sxFreeSymbols,
  sxReplaceSymbol,
  sxSub,
} from '../exact-expression/sx.js';
import { printSx, requireVariable, sxConstantSign, toSx } from '../exact-expression/sx-text.js';
import { NotAlgebraicError, readAlgebraic } from '../number-fields/algebraic-tower.js';
import { type BoolNode, parseBooleanFormula } from '../symbolic-logic/boolean-formula.js';
import { type SymInput, toExprString } from '../symbolic-toolbox/sym-core.js';
import { constantNames, readPolynomialForm } from './algebraic-functions.js';
import { cellBranches, cellFormula, pointRecord } from './cell-text.js';
import {
  buildCells,
  type CellTree,
  type ExactPoint,
  type SectionRoot,
  type StackCell,
} from './cell-tree.js';
import {
  PolynomialBasis,
  readSignFormula,
  signHolds,
  type SignFormula,
} from './polynomial-formula.js';

const MAX_VARIABLES = 10;

interface System {
  readonly node: BoolNode;
  readonly basis: PolynomialBasis;
  readonly formula: SignFormula;
  /** The variables of the caller with the constant in front. */
  readonly names: readonly string[];
  readonly constant: 'pi' | 'e' | undefined;
  /** The quantifiers of the caller and of the new variables. */
  readonly quantifiers: ReadonlyArray<'exists' | 'forall'>;
}

/** The names of a variable list. */
export function readVariables(vars: string | readonly string[], caller: string): string[] {
  const list = (typeof vars === 'string' ? [vars] : vars) as readonly string[];
  if (!Array.isArray(list) || list.length === 0) {
    throw new TypeError(`${caller}: the variables must be a name or a list of names`);
  }
  const names = list.map((v: string) => requireVariable(v, caller));
  if (new Set(names).size !== names.length) {
    throw new RangeError(`${caller}: a variable occurs twice`);
  }
  return names;
}

/**
 * A formula tree with its polynomials, or null when a side has other functions than roots, absolute
 * values and rational functions of `vars`.
 */
export function readSystem(
  node: BoolNode,
  vars: readonly string[],
  quantifiers: ReadonlyArray<'exists' | 'forall'> = []
): System | null {
  const form = readPolynomialForm(node);
  if (form === null) return null;
  const front = form.constant === null ? [] : [form.constant];
  const all = [...front, ...vars, ...form.helpers];
  if (all.length > MAX_VARIABLES) return null;
  const basis = new PolynomialBasis(all);
  const formula = readSignFormula(form.node, basis);
  if (formula === null) return null;
  return {
    node,
    basis,
    formula,
    names: all.slice(0, front.length + vars.length - quantifiers.length),
    constant: form.constant === null ? undefined : constantNames[form.constant],
    quantifiers: [...quantifiers, ...form.helpers.map(() => 'exists' as const)],
  };
}

/** The text of a formula argument: a formula, a list of formulas that all hold, or a `SymExpr`. */
export function readFormulaText(formula: SymInput | readonly SymInput[], caller: string): string {
  if (Array.isArray(formula) && formula.length > 0) {
    return formula.map((f: SymInput) => `(${toExprString(f)})`).join(' && ');
  }
  const text = Array.isArray(formula) ? '' : toExprString(formula as SymInput);
  if (text.trim() === '') throw new TypeError(`${caller}: the formula must be a nonempty text`);
  return text;
}

function requireSystem(
  formula: SymInput | readonly SymInput[],
  vars: string | readonly string[],
  caller: string
): System {
  const names = readVariables(vars, caller);
  const system = readSystem(parseBooleanFormula(readFormulaText(formula, caller)), names);
  if (system === null) {
    throw new RangeError(
      `${caller}: needs relations between rational functions, roots and absolute values of the ` +
        'listed variables, with algebraic numbers and at most one of pi and e'
    );
  }
  return system;
}

/** The exact decomposition of a polynomial system as a formula, or null for another system. */
export function decomposeSystem(
  node: BoolNode,
  vars: readonly string[],
  quantifiers: ReadonlyArray<'exists' | 'forall'>,
  caller: string
): string | null {
  const system = readSystem(node, vars, quantifiers);
  return system === null
    ? null
    : cellFormula(cellsOf(system), system.names, caller, system.constant);
}

const cellsOf = (
  { basis, formula, constant, quantifiers }: System,
  options: { open?: boolean; samples?: boolean } = {}
): CellTree => buildCells(basis, formula, { ...options, constant, quantifiers });

const floorOf = (r: Fraction): bigint => {
  const q = r.numerator / r.denominator;
  return r.numerator % r.denominator !== 0n && r.numerator < 0n ? q - 1n : q;
};

/** The integers at or below the two ends of an isolated root, equal when the floor is known. */
function floorOfRoot({ root }: SectionRoot): { floor: bigint; whole: boolean } {
  for (let k = 0; k < 4000; k++) {
    const low = floorOf(root.lo);
    if (root.exact) return { floor: low, whole: root.lo.denominator === 1n };
    // The root is strictly inside its interval.
    const high = floorOf(root.hi);
    if (low === high || (root.hi.denominator === 1n && high === low + 1n)) {
      return { floor: low, whole: false };
    }
    // An integer between the ends can be the root itself.
    const middle = new Fraction(low + 1n, 1n);
    if (root.signAt(middle) === 0) return { floor: low + 1n, whole: true };
    root.bisect();
  }
  throw new RangeError('a root is too close to an integer');
}

/**
 * Whether a formula in one variable holds for an integer (`'exists'`) or for all (`'forall'`), or null
 * for a formula with other functions.
 */
export function decideOverIntegers(
  node: BoolNode,
  variable: string,
  quantifier: 'exists' | 'forall'
): boolean | null {
  const system = readSystem(node, [variable]);
  if (system === null) return null;
  const goal = quantifier === 'exists';
  let tree = cellsOf(system);
  if (system.constant !== undefined && tree.kind === 'stack') tree = tree.cells[0].child;
  if (tree.kind === 'const') return tree.value;
  const found = tree.cells.some((c) => {
    if (holds(c.child) !== goal) return false;
    if (c.low === null || c.high === null) return true;
    const low = floorOfRoot(c.low);
    if (c.section) return low.whole;
    const high = floorOfRoot(c.high);
    return low.floor + 1n < high.floor + (high.whole ? 0n : 1n);
  });
  return found === goal;
}

/** Result of {@link GenericCylindricalDecomposition}. */
export interface GenericDecomposition {
  /** The cells of full dimension where the formula holds, as a cylindrical formula. */
  region: string;
  /** Equations of the surfaces that contain every other solution: `'p == 0 || q == 0'`. */
  boundary: string;
}

/**
 * The part of full dimension of the solutions of polynomial inequalities, and equations for surfaces
 * that contain the rest (Wolfram `GenericCylindricalDecomposition`).
 *
 * The open cells have rational sample points, so this is much faster than `CylindricalDecomposition`.
 *
 * @param formula - Relations between rational functions, roots and absolute values, joined by `&&`,
 *   `||`, `!`; a list means that all hold
 * @param vars - The variables in the order of the decomposition, at most 10 with the
 *   roots and absolute values
 * @throws RangeError when the formula has other functions or other names
 *
 * @example
 * GenericCylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y'])
 * // => { region: '-1 < x && x < 1 && -sqrt(1 - x^2) < y && y < sqrt(1 - x^2)',
 * //      boundary: 'x - 1 == 0 || x + 1 == 0 || x^2 + y^2 - 1 == 0' }
 */
export function GenericCylindricalDecomposition(
  formula: SymInput | readonly SymInput[],
  vars: string | readonly string[]
): GenericDecomposition {
  const caller = 'GenericCylindricalDecomposition';
  const system = requireSystem(formula, vars, caller);
  const { basis, names, constant } = system;
  const tree = cellsOf(system, { open: true });
  const own = constant === undefined ? '' : names[0];
  const surfaces = basis.polynomials
    .filter((p) => p.level < names.length && (constant === undefined || p.level > 0))
    .sort((a, b) => a.level - b.level || a.id - b.id)
    .map((p) => `${own === '' ? p.text : p.text.replaceAll(own, constant ?? '')} == 0`);
  return {
    region: cellFormula(tree, names, caller, constant),
    boundary: surfaces.length === 0 ? 'false' : surfaces.join(' || '),
  };
}

const holds = (tree: CellTree): boolean =>
  tree.kind === 'const' ? tree.value : tree.cells.some((c) => holds(c.child));

/** One sample point in every connected group of neighbouring cells where the formula holds. */
function samplePoints(tree: CellTree, base: ExactPoint | null): ExactPoint[] {
  if (tree.kind === 'const') return tree.value && base !== null ? [base] : [];
  const out: ExactPoint[] = [];
  let run: StackCell[] = [];
  const close = (): void => {
    const best = run.find((c) => !c.section) ?? run[0];
    if (best?.sample) out.push(best.sample);
    run = [];
  };
  for (const c of tree.cells) {
    // Neighbours in one stack that belong to the set as a whole are connected.
    if (c.child.kind === 'const' && c.child.value) {
      run.push(c);
      continue;
    }
    close();
    if (holds(c.child)) out.push(...samplePoints(c.child, c.sample));
  }
  close();
  return out;
}

/**
 * Points of the solution set of a polynomial system, with at least one in each connected component
 * (Wolfram `SemialgebraicComponentInstances`).
 *
 * @param formula - Relations between rational functions, roots and absolute values, joined by `&&`,
 *   `||`, `!`; a list means that all hold
 * @param vars - The variables, at most 8
 * @returns One record of exact coordinates for each point; an empty list when there is no solution
 * @throws RangeError when the formula is not a polynomial system in `vars`
 *
 * @example
 * SemialgebraicComponentInstances('x^2 > 2', 'x') // => [{ x: '-3' }, { x: '3' }]
 * SemialgebraicComponentInstances('x^3 == 2', 'x') // => [{ x: '2^(1/3)' }]
 */
export function SemialgebraicComponentInstances(
  formula: SymInput | readonly SymInput[],
  vars: string | readonly string[]
): Array<Record<string, string>> {
  const caller = 'SemialgebraicComponentInstances';
  const system = requireSystem(formula, vars, caller);
  const { names } = system;
  if (system.constant !== undefined) {
    throw new RangeError(
      `${caller}: exact points need algebraic coefficients, not ${system.constant}`
    );
  }
  const tree = cellsOf(system, { samples: true });
  if (tree.kind === 'const') {
    return tree.value ? [Object.fromEntries(names.map((v) => [v, '0']))] : [];
  }
  return samplePoints(tree, null).map((p) => pointRecord(p, names, caller));
}

/** A cylindrical decomposition as a value; see {@link CylindricalDecompositionFunction}. */
export interface CylindricalDecompositionFunctionResult {
  readonly kind: 'CylindricalDecompositionFunction';
  /** The variables in the order of the decomposition. */
  readonly variables: readonly string[];
  /** The conditions of each cell group, in ascending order of the first variable. */
  readonly cells: readonly string[];
  /**
   * Whether a point is in the set. The coordinates are exact: numbers, fractions or constants such as
   * `'sqrt(2)'`. A decimal number stands for its decimal digits.
   */
  contains(...values: SymInput[]): boolean;
  /** The cylindrical formula. */
  toString(): string;
}

/** The sign of a constant: exact for an algebraic number, numeric for others such as `pi - 3`. */
function exactSign(e: Sx, caller: string): -1 | 0 | 1 | null {
  try {
    const {
      field,
      values: [a],
    } = readAlgebraic([printSx(e)], caller);
    return field.isRealElement(a) ? field.sign(a) : null;
  } catch (error) {
    if (error instanceof NotAlgebraicError) return sxConstantSign(e);
    throw error;
  }
}

/**
 * The cylindrical decomposition of a polynomial system as a function of a point (Wolfram
 * `CylindricalDecompositionFunction`, the result of
 * `CylindricalDecomposition[ineqs, vars, "Function"]`).
 *
 * @param formula - Relations between rational functions, roots and absolute values, joined by `&&`,
 *   `||`, `!`; a list means that all hold
 * @param vars - The variables in the order of the decomposition, at most 10 with the
 *   roots and absolute values
 * @throws RangeError when the formula has other functions or other names
 *
 * @example
 * const f = CylindricalDecompositionFunction('x^2 + y^2 <= 1', ['x', 'y']);
 * f.contains('3/5', '4/5') // => true
 * f.contains(1, 1)         // => false
 * String(f) // => '-1 <= x && x <= 1 && -sqrt(1 - x^2) <= y && y <= sqrt(1 - x^2)'
 */
export function CylindricalDecompositionFunction(
  formula: SymInput | readonly SymInput[],
  vars: string | readonly string[]
): CylindricalDecompositionFunctionResult {
  const caller = 'CylindricalDecompositionFunction';
  const system = requireSystem(formula, vars, caller);
  const names = system.constant === undefined ? system.names : system.names.slice(1);
  const cells = cellBranches(cellsOf(system), system.names, caller, system.constant);
  const contains = (...values: SymInput[]): boolean => {
    if (values.length !== names.length) {
      throw new RangeError(`${caller}: needs ${names.length} coordinates`);
    }
    const at = values.map((v) => {
      const e = toSx(
        v instanceof Fraction ? v.toString() : toExprString(v),
        caller,
        'a coordinate'
      );
      if (sxFreeSymbols(e).size > 0)
        throw new RangeError(`${caller}: a coordinate is not a number`);
      return e;
    });
    const truth = (node: BoolNode): boolean => {
      switch (node.kind) {
        case 'const':
          return node.value;
        case 'atom':
          return false;
        case 'not':
          return !truth(node.child);
        case 'rel': {
          let e = sxSub(toSx(node.lhs, caller, 'a side'), toSx(node.rhs, caller, 'a side'));
          try {
            names.forEach((v, i) => (e = sxReplaceSymbol(e, v, at[i])));
          } catch (error) {
            // A relation does not hold where a side is not defined.
            if (error instanceof SxDomainError) return false;
            throw error;
          }
          const s = exactSign(e, caller);
          if (s === null) return false;
          return signHolds(node.op, s);
        }
        case 'and':
          return truth(node.left) && truth(node.right);
        case 'or':
          return truth(node.left) || truth(node.right);
        case 'xor':
          return truth(node.left) !== truth(node.right);
        case 'iff':
          return truth(node.left) === truth(node.right);
        default:
          return !truth(node.left) || truth(node.right);
      }
    };
    return truth(system.node);
  };
  return Object.freeze({
    kind: 'CylindricalDecompositionFunction',
    variables: names,
    cells,
    contains,
    toString: () => (cells.length === 0 ? 'false' : cells.join(' || ')),
  });
}
