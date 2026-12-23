/**
 * The backsolve step of SymbolicRegression.jl (`Backsolve.jl`, `EvaluateInverse.jl`):
 * invert the path from the root to a subtree row by row, then fit the values that the
 * subtree should have with a sparse weighted sum of library terms.
 *
 * @packageDocumentation
 */

import {
  forEachScalar,
  getScalarUnaryOperator,
  scalarSize,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import { compileScalar } from '../scalar-compile.js';
import type { MutationSearchAccess } from '../scalar-mutate.js';

/** Options of the backsolve mutation, with the defaults of PySR. */
export interface BacksolveOptions {
  /** Largest number of library terms. Default 500. */
  readonly maxLibrarySize?: number;
  /** Largest number of terms in the fitted sum. Default 8. */
  readonly maxTerms?: number;
  /** Smallest relative decrease of the residual for one more term. Default 0.001. */
  readonly minImprovement?: number;
  /** Subtrees that are tried before the mutation gives up. Default 8. */
  readonly nodeAttempts?: number;
}

/** Child positions from the root to a node. */
type Path = readonly number[];

/** Values per row; `valid` is 0 where the inversion left the domain. */
interface MaskedValues {
  readonly values: Float64Array;
  readonly valid: Uint8Array;
}

const unary =
  (name: string) =>
  (y: number): number =>
    getScalarUnaryOperator(name)!.evaluate(y);

/** `x` for `f(x) = y`, on the branch near 0. An operator without an entry has no inverse. */
const UNARY_INVERSE: Readonly<Record<string, (y: number) => number>> = {
  sin: Math.asin,
  asin: Math.sin,
  cos: Math.acos,
  acos: Math.cos,
  tan: Math.atan,
  atan: Math.tan,
  sinh: Math.asinh,
  asinh: Math.sinh,
  cosh: Math.acosh,
  acosh: Math.cosh,
  tanh: /* @__PURE__ */ unary('atanh_clip'),
  atanh: Math.tanh,
  atanh_clip: Math.tanh,
  square: Math.sqrt,
  sqrt: (y) => y * y,
  sqrt_abs: (y) => y * y,
  cube: Math.cbrt,
  cbrt: (y) => y * y * y,
  exp: Math.log,
  log: Math.exp,
  log_abs: Math.exp,
  log2: (y) => 2 ** y,
  log2_abs: (y) => 2 ** y,
  log10: (y) => 10 ** y,
  log10_abs: (y) => 10 ** y,
  log1p: Math.expm1,
  log1p_abs: Math.expm1,
  acosh_abs: (y) => Math.cosh(y) - 1,
  neg: (y) => -y,
  inv: (y) => 1 / y,
};

/** Argument `index` of `op` for the value `y` and the other arguments `args`. */
function invertOperator(
  op: string,
  index: number,
  y: number,
  args: readonly number[]
): number | undefined {
  const others = (combine: (a: number, b: number) => number, from: number, start: number): number =>
    args.reduce((acc, arg, i) => (i === index || i < from ? acc : combine(acc, arg)), start);
  const plus = (a: number, b: number): number => a + b;
  const times = (a: number, b: number): number => a * b;
  switch (op) {
    case '+':
      return y - others(plus, 0, 0);
    case '*':
      return y / others(times, 0, 1);
    case '-':
      if (args.length === 1) return -y;
      return index === 0 ? y + others(plus, 1, 0) : args[0]! - others(plus, 1, 0) - y;
    case '/':
      return index === 0 ? y * others(times, 1, 1) : args[0]! / others(times, 1, 1) / y;
    case '^':
    case 'pow_abs':
      return index === 0 ? y ** (1 / args[1]!) : Math.log(y) / Math.log(args[0]!);
    case 'fma':
    case 'muladd':
      if (index === 2) return y - args[0]! * args[1]!;
      return (y - args[2]!) / args[1 - index]!;
    default:
      return undefined;
  }
}

function childrenOf(node: ScalarNode): readonly ScalarNode[] {
  if (node.kind === 'call') return [node.arg];
  return node.kind === 'op' ? node.args : [];
}

/**
 * The values that the node at `path` must have for `root` to give `target`. A row is
 * valid when every step gives a finite value. `null` when an operator on the path has
 * no inverse.
 */
export function invertAtPath(
  root: ScalarNode,
  path: Path,
  target: Float64Array,
  evaluate: (node: ScalarNode) => MaskedValues
): MaskedValues | null {
  const values = Float64Array.from(target);
  const valid = Uint8Array.from(target, (y) => (Number.isFinite(y) ? 1 : 0));
  let node = root;
  for (const index of path) {
    const children = childrenOf(node);
    if (node.kind === 'call') {
      const { fn } = node;
      if (!Object.hasOwn(UNARY_INVERSE, fn)) return null;
      const inverse = UNARY_INVERSE[fn]!;
      for (let row = 0; row < values.length; row += 1) values[row] = inverse(values[row]!);
    } else if (node.kind === 'op') {
      const { op } = node;
      const siblings = children.map((child, i) => (i === index ? undefined : evaluate(child)));
      const args = new Array<number>(children.length).fill(Number.NaN);
      for (let row = 0; row < values.length; row += 1) {
        siblings.forEach((sibling, i) => {
          if (sibling === undefined) return;
          args[i] = sibling.values[row]!;
          if (sibling.valid[row] === 0) valid[row] = 0;
        });
        const x = invertOperator(op, index, values[row]!, args);
        if (x === undefined) return null;
        values[row] = x;
      }
    }
    for (let row = 0; row < values.length; row += 1) {
      if (!Number.isFinite(values[row]!)) valid[row] = 0;
    }
    node = children[index]!;
  }
  return { values, valid };
}

/** Solves `A x = b` for a symmetric positive definite matrix, or returns `null`. */
function solveCholesky(a: readonly number[][], b: readonly number[]): number[] | null {
  const n = b.length;
  const l = a.map((row) => row.slice());
  for (let j = 0; j < n; j += 1) {
    let pivot = l[j]![j]!;
    for (let k = 0; k < j; k += 1) pivot -= l[j]![k]! ** 2;
    if (!(pivot > 0)) return null;
    const d = Math.sqrt(pivot);
    l[j]![j] = d;
    for (let i = j + 1; i < n; i += 1) {
      let sum = l[i]![j]!;
      for (let k = 0; k < j; k += 1) sum -= l[i]![k]! * l[j]![k]!;
      l[i]![j] = sum / d;
    }
  }
  const x = b.slice();
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < i; k += 1) x[i]! -= l[i]![k]! * x[k]!;
    x[i]! /= l[i]![i]!;
  }
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let k = i + 1; k < n; k += 1) x[i]! -= l[k]![i]! * x[k]!;
    x[i]! /= l[i]![i]!;
  }
  return x;
}

/** The normal equations with unit diagonal, with a growing ridge when they are singular. */
function solveNormalized(a: readonly number[][], b: readonly number[]): number[] {
  for (const ridge of [0, 1e-10, 1e-8, 1e-6]) {
    const x = solveCholesky(
      a.map((row, i) => row.map((value, j) => (i === j ? value + ridge : value))),
      b
    );
    if (x !== null) return x;
  }
  return b.map(() => 0);
}

/** Limits of {@link greedySelection}. */
export interface GreedySelectionOptions {
  /** Complexity of each column as a term of the sum. */
  readonly termCosts: readonly number[];
  /** Extra complexity of each term after the first. */
  readonly joinCost: number;
  readonly budget: number;
  readonly maxTerms: number;
  readonly minImprovement: number;
}

/**
 * Sparse least squares by forward selection under a complexity budget, from the Gram
 * matrix of the columns, their products with the target, and the squared norm of the
 * target. The result has one coefficient per column, or is `null` without a fit.
 */
export function greedySelection(
  gram: readonly number[][],
  projections: readonly number[],
  squaredNorm: number,
  options: GreedySelectionOptions
): number[] | null {
  const { termCosts, joinCost, budget, maxTerms, minImprovement } = options;
  const tol = Number.EPSILON;
  const norms = gram.map((row, i) => Math.sqrt(Math.max(row[i]!, 0)));
  const usable = norms.map((norm) => norm > tol);
  const scale = norms.map((norm) => Math.max(norm, tol));
  const g = projections.map((value, i) => value / scale[i]!);
  const cell = (i: number, j: number): number => gram[i]![j]! / (scale[i]! * scale[j]!);

  let remaining = budget;
  let active: number[] = [];
  let solution: number[] = [];
  let residual = Math.sqrt(Math.max(squaredNorm, 0));
  const targetScale = Math.max(residual, 1);
  let correlation = g.slice();
  while (active.length < maxTerms) {
    const extra = active.length === 0 ? 0 : joinCost;
    let best = -1;
    let bestCorrelation = 0;
    for (let j = 0; j < g.length; j += 1) {
      if (!usable[j] || active.includes(j) || termCosts[j]! + extra > remaining) continue;
      const size = Math.abs(correlation[j]!);
      if (size > bestCorrelation) {
        bestCorrelation = size;
        best = j;
      }
    }
    if (best < 0) break;
    const trial = [...active, best];
    const matrix = trial.map((i) => trial.map((j) => cell(i, j)));
    const x = solveNormalized(
      matrix,
      trial.map((i) => g[i]!)
    );
    let square = squaredNorm;
    trial.forEach((i, row) => {
      let product = 0;
      trial.forEach((_, column) => (product += matrix[row]![column]! * x[column]!));
      square += x[row]! * (product - 2 * g[i]!);
    });
    const next = Math.sqrt(Math.max(square, 0));
    const improvement = (residual - next) / Math.max(residual, tol * targetScale);
    if (!(improvement >= minImprovement)) break;
    active = trial;
    solution = x;
    residual = next;
    remaining -= termCosts[best]! + extra;
    if (residual <= tol * 100 * targetScale) break;
    correlation = g.map((value, j) =>
      trial.reduce((sum, i, k) => sum - cell(j, i) * solution[k]!, value)
    );
  }
  if (active.length === 0) return null;
  const coefficients = new Array<number>(g.length).fill(0);
  active.forEach((j, k) => (coefficients[j] = solution[k]! / scale[j]!));
  return coefficients.some((c) => Math.abs(c) > tol * 100) ? coefficients : null;
}

function dot(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i]! * b[i]!;
  return sum;
}

const isFiniteColumn = ({ values, valid }: MaskedValues): boolean =>
  values.every((value, i) => valid[i] === 1 && Number.isFinite(value));

interface Library {
  readonly terms: readonly ScalarNode[];
  readonly columns: readonly Float64Array[];
  readonly gram: number[][];
}

/** The constant 1, the features, and the subtrees of the population, without repeats. */
function buildLibrary(
  search: MutationSearchAccess,
  limit: number,
  evaluate: (node: ScalarNode) => MaskedValues
): Library {
  const candidates: ScalarNode[] = [
    { kind: 'number', value: 1 },
    ...search.variables.map((name): ScalarNode => ({ kind: 'symbol', name })),
  ];
  const members = [...search.population].sort((a, b) => a.loss - b.loss);
  for (const member of members) {
    if (candidates.length >= limit) break;
    forEachScalar(member.node, (node) => {
      if (candidates.length < limit) candidates.push(node);
    });
  }
  const terms: ScalarNode[] = [];
  const columns: Float64Array[] = [];
  const seen = new Set<string>();
  for (const term of candidates) {
    const result = evaluate(term);
    if (!isFiniteColumn(result)) continue;
    const key = result.values.join();
    if (seen.has(key)) continue;
    seen.add(key);
    terms.push(term);
    columns.push(result.values);
  }
  const gram = columns.map((a) => columns.map((b) => dot(a, b)));
  return { terms, columns, gram };
}

/** `c1 * t1 + c2 * t2 + ...`; a coefficient of 1 is left out. */
function weightedSum(terms: readonly ScalarNode[], coefficients: readonly number[]): ScalarNode {
  const tiny = Number.EPSILON * 100;
  const addends = coefficients.flatMap((c, i): ScalarNode[] => {
    if (!(Math.abs(c) > tiny)) return [];
    const term = terms[i]!;
    if (Math.abs(c - 1) < tiny) return [term];
    return [{ kind: 'op', op: '*', args: [{ kind: 'number', value: c }, term] }];
  });
  return addends.reduce((sum, addend) => ({ kind: 'op', op: '+', args: [sum, addend] }));
}

function pathsBelow(node: ScalarNode, path: Path = []): Path[] {
  return childrenOf(node).flatMap((child, i) => {
    const here = [...path, i];
    return [here, ...pathsBelow(child, here)];
  });
}

const nodeAt = (root: ScalarNode, path: Path): ScalarNode =>
  path.reduce((node, index) => childrenOf(node)[index]!, root);

function replaceAt(node: ScalarNode, path: Path, value: ScalarNode): ScalarNode {
  if (path.length === 0) return value;
  const [head, ...rest] = path as readonly [number, ...number[]];
  if (node.kind === 'call') return { ...node, arg: replaceAt(node.arg, rest, value) };
  if (node.kind !== 'op') return node;
  return { ...node, args: node.args.map((a, i) => (i === head ? replaceAt(a, rest, value) : a)) };
}

/** Complexity of `c * term` above that of `term`: the constant and the product. */
const ADDEND_COST = 2;

/**
 * One backsolve step on `root`. Returns the changed tree when its cost is lower than the
 * cost of the parent, else `null`.
 */
export function backsolveTree(
  root: ScalarNode,
  rng: SeededRng,
  grammar: ScalarGrammar,
  search: MutationSearchAccess,
  options: BacksolveOptions
): ScalarNode | null {
  const { maxLibrarySize = 500, maxTerms = 8, minImprovement = 1e-3, nodeAttempts = 8 } = options;
  if (!grammar.binary.includes('+') || !grammar.binary.includes('*')) return null;
  const paths = pathsBelow(root);
  if (paths.length === 0) return null;
  const { variables, parameterNames, columns, observed, parameters } = search;
  const evaluate = (node: ScalarNode): MaskedValues =>
    compileScalar(node, { variables, parameters: parameterNames }).evaluate(columns, parameters);
  const rows = observed.length;
  const parentSize = scalarSize(root);
  const parentCost = search.costOf(root, parameters);
  let library: Library | undefined;

  for (let attempt = 0; attempt < nodeAttempts; attempt += 1) {
    const path = paths[rng.nextInt(paths.length)]!;
    const node = nodeAt(root, path);
    const wanted = invertAtPath(root, path, observed, evaluate);
    if (wanted === null) continue;
    let count = 0;
    for (const flag of wanted.valid) count += flag;
    if (count < Math.min(10, rows)) continue;
    const budget = grammar.maxSize - (parentSize - scalarSize(node));
    if (budget < 1) continue;
    const current = evaluate(node);
    if (!isFiniteColumn(current)) continue;
    library ??= buildLibrary(search, Math.max(maxLibrarySize, 1 + variables.length), evaluate);

    // Rows without a wanted value keep their present value.
    const target = wanted.values.map((y, i) => (wanted.valid[i] === 1 ? y : current.values[i]!));
    const terms = [...library.terms, node];
    const extra = library.columns.map((column) => dot(column, current.values));
    const gram = [
      ...library.gram.map((row, i) => [...row, extra[i]!]),
      [...extra, dot(current.values, current.values)],
    ];
    const coefficients = greedySelection(
      gram,
      [...library.columns, current.values].map((column) => dot(column, target)),
      dot(target, target),
      {
        termCosts: terms.map((term) => scalarSize(term) + ADDEND_COST),
        joinCost: 1,
        budget,
        maxTerms,
        minImprovement,
      }
    );
    if (coefficients === null) continue;
    const child = replaceAt(root, path, weightedSum(terms, coefficients));
    if (scalarSize(child) > grammar.maxSize) continue;
    const cost = search.costOf(child, parameters);
    const better = Number.isFinite(parentCost)
      ? cost < parentCost - 1e-10 * Math.max(1, Math.abs(parentCost))
      : Number.isFinite(cost);
    if (better) return child;
  }
  return null;
}
