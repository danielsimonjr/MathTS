/**
 * Mutation and crossover operators over {@link ScalarNode} trees.
 *
 * @packageDocumentation
 */

import {
  createScalarBuilder,
  getScalarOperator,
  mapScalar,
  scalarGrammarAccepts,
  type LoweredScalarFn,
  type ScalarGrammar,
  type ScalarNode,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import { evaluateScalar } from './scalar-eval.js';

/** Probability of negating a perturbed constant when mutating a numeric leaf. */
export const MUTATE_CONSTANT_NEGATE_PROBABILITY = 0.00743;

/** Default mutation weights (optimize/backsolve omitted). Draw order. */
export const DEFAULT_MUTATION_WEIGHTS = {
  rotateTree: 4.26,
  addNode: 2.47,
  deleteNode: 0.87,
  mutateOperator: 0.293,
  identity: 0.273,
  swapOperands: 0.198,
  mutateFeature: 0.1,
  mutateConstant: 0.0346,
  insertNode: 0.0112,
  simplifyConstants: 0.00209,
  randomizeTree: 0.000502,
} as const;

/** Names one mutation operator, a key of {@link DEFAULT_MUTATION_WEIGHTS}. */
export type MutationWeightKey = keyof typeof DEFAULT_MUTATION_WEIGHTS;

const MUTATION_DRAW_ORDER: readonly MutationWeightKey[] = [
  'rotateTree',
  'addNode',
  'deleteNode',
  'mutateOperator',
  'identity',
  'swapOperands',
  'mutateFeature',
  'mutateConstant',
  'insertNode',
  'simplifyConstants',
  'randomizeTree',
];

/** Context for mutation operators (no hidden defaults). */
export interface ScalarMutationContext {
  readonly grammar: ScalarGrammar;
  readonly perturbationFactor: number;
  readonly temperature: number;
  /** Chance that a changed constant changes sign. Default {@link MUTATE_CONSTANT_NEGATE_PROBABILITY}. */
  readonly negateProbability?: number;
  /** The running search. Present when a search calls the mutation. */
  readonly search?: MutationSearchAccess;
}

/** What a mutation can read from the running search. */
export interface MutationSearchAccess {
  readonly variables: readonly string[];
  /** Data columns in the order of `variables`. */
  readonly columns: readonly Float64Array[];
  readonly observed: Float64Array;
  readonly parameterNames: readonly string[];
  /** Parameter values of the parent, in the order of `parameterNames`. */
  readonly parameters: Float64Array;
  /** The evolved trees of the island, with the loss of each. */
  readonly population: readonly { readonly node: ScalarNode; readonly loss: number }[];
  /** Loss of a tree plus the constant parsimony. */
  costOf(node: ScalarNode, parameters: Float64Array): number;
  /** Refits the constants of an evolved tree; `null` when it has none that the search fits. */
  refit(
    node: ScalarNode,
    rng: SeededRng
  ): { readonly node: ScalarNode; readonly parameters: Float64Array } | null;
}

/** Defines one scalar mutation that returns a new node, or null when it does not apply. */
export type ScalarMutationOperator = (
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
) => ScalarNode | null;

type Path = readonly number[];

const builder = createScalarBuilder();

function childrenOf(node: ScalarNode): readonly ScalarNode[] {
  if (node.kind === 'call') {
    return [node.arg];
  }
  if (node.kind === 'op') {
    return node.args;
  }
  return [];
}

/**
 * Paths are child indices from the root: `op.args[i]` is index `i`, and a call's
 * argument is index `0`. A call must own a path step, or a node under `sin(...)`
 * would share the path of the call itself.
 */
function collectPaths(node: ScalarNode, predicate: (n: ScalarNode, path: Path) => boolean): Path[] {
  const out: Path[] = [];
  function walk(n: ScalarNode, path: Path): void {
    if (predicate(n, path)) {
      out.push(path);
    }
    childrenOf(n).forEach((child, i) => walk(child, [...path, i]));
  }
  walk(node, []);
  return out;
}

function nodeAt(root: ScalarNode, path: Path): ScalarNode {
  let cur = root;
  for (const idx of path) {
    const child = childrenOf(cur)[idx];
    if (child === undefined) {
      throw new Error('invalid path');
    }
    cur = child;
  }
  return cur;
}

function replaceAt(root: ScalarNode, path: Path, replacement: ScalarNode): ScalarNode {
  if (path.length === 0) {
    return replacement;
  }
  const [head, ...rest] = path;
  if (root.kind === 'call') {
    return { kind: 'call', fn: root.fn, arg: replaceAt(root.arg, rest, replacement) };
  }
  if (root.kind !== 'op') {
    return root;
  }
  const newArgs = root.args.map((child, i) =>
    i === head ? replaceAt(child, rest, replacement) : child
  );
  return { kind: 'op', op: root.op, args: newArgs };
}

/**
 * A call node over `arg`. `fn` is already a lowered MathTS name, so the builder's
 * `call` is not used: it would lower `log` (natural) to `log10` a second time.
 */
function callNode(fn: LoweredScalarFn, arg: ScalarNode): ScalarNode {
  return { kind: 'call', fn, arg };
}

function leafNames(grammar: ScalarGrammar): string[] {
  const params = grammar.parameters ?? [];
  return [...grammar.variables, ...params];
}

function drawLeaf(grammar: ScalarGrammar, rng: SeededRng): ScalarNode {
  const names = leafNames(grammar);
  const literals = grammar.literals ?? [];
  const kindCount = names.length + literals.length;
  if (kindCount === 0) {
    return builder.symbol(grammar.variables[0] ?? 'x');
  }
  const pick = rng.nextInt(kindCount);
  if (pick < names.length) {
    return builder.symbol(names[pick]);
  }
  return builder.number(literals[pick - names.length]);
}

function accepts(grammar: ScalarGrammar, node: ScalarNode): boolean {
  return scalarGrammarAccepts(grammar, node);
}

/**
 * Returns the input unchanged. Does not consume `rng`. The weight key is `identity`;
 * the export carries a longer name because
 * `@danielsimonjr/mathts-functions` already exports the matrix `identity`.
 */
export function identityMutation(
  node: ScalarNode,
  _rng?: SeededRng,
  _ctx?: ScalarMutationContext
): ScalarNode | null {
  return node;
}

/** Perturb one numeric leaf; `null` when none or grammar rejects. */
export function mutateConstant(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const paths = collectPaths(node, (n) => n.kind === 'number');
  if (paths.length === 0) {
    return null;
  }
  const path = paths[rng.nextInt(paths.length)];
  const target = nodeAt(node, path);
  if (target.kind !== 'number') {
    return null;
  }
  let value = target.value;
  const factor = 1 + (2 * rng.next() - 1) * (ctx.perturbationFactor * ctx.temperature);
  value *= factor;
  if (rng.next() < (ctx.negateProbability ?? MUTATE_CONSTANT_NEGATE_PROBABILITY)) {
    value = -value;
  }
  const next = replaceAt(node, path, builder.number(value));
  return accepts(ctx.grammar, next) ? next : null;
}

/** Operators of the grammar that build an `op` node: two arguments, then three or more. */
function multiArgumentOperators(grammar: ScalarGrammar): readonly ScalarOperator[] {
  return grammar.nary === undefined || grammar.nary.length === 0
    ? grammar.binary
    : [...grammar.binary, ...grammar.nary];
}

function arityOf(op: ScalarOperator): number {
  return getScalarOperator(op)?.arity ?? 2;
}

/** The other operators of the grammar with the same number of arguments. */
function operatorAlternatives(grammar: ScalarGrammar, op: ScalarOperator): ScalarOperator[] {
  const arity = arityOf(op);
  return arity === 2
    ? grammar.binary.filter((other) => other !== op)
    : (grammar.nary ?? []).filter((other) => other !== op && arityOf(other) === arity);
}

/** `op` over `subtree` and new leaves; `subtree` goes to a random argument position. */
function wrapInOperator(
  op: ScalarOperator,
  subtree: ScalarNode,
  grammar: ScalarGrammar,
  rng: SeededRng
): ScalarNode {
  const arity = arityOf(op);
  if (arity === 2) {
    const leaf = drawLeaf(grammar, rng);
    return rng.next() < 0.5 ? builder.op(op, [subtree, leaf]) : builder.op(op, [leaf, subtree]);
  }
  const position = rng.nextInt(arity);
  const args = Array.from({ length: arity }, (_, i) =>
    i === position ? subtree : drawLeaf(grammar, rng)
  );
  return builder.op(op, args);
}

/** Replace one operator or call name; `null` on failure. */
export function mutateOperator(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const opPaths = collectPaths(
    node,
    (n) => n.kind === 'op' && operatorAlternatives(ctx.grammar, n.op).length > 0
  );
  const callPaths = collectPaths(
    node,
    (n) => n.kind === 'call' && ctx.grammar.unary.some((fn) => fn !== n.fn)
  );
  const choices: { path: Path; kind: 'op' | 'call' }[] = [
    ...opPaths.map((path) => ({ path, kind: 'op' as const })),
    ...callPaths.map((path) => ({ path, kind: 'call' as const })),
  ];
  if (choices.length === 0) {
    return null;
  }
  const pick = choices[rng.nextInt(choices.length)];
  const current = nodeAt(node, pick.path);
  if (pick.kind === 'op' && current.kind === 'op') {
    const alts = operatorAlternatives(ctx.grammar, current.op);
    const op = alts[rng.nextInt(alts.length)];
    const next = replaceAt(node, pick.path, { kind: 'op', op, args: current.args });
    return accepts(ctx.grammar, next) ? next : null;
  }
  if (pick.kind === 'call' && current.kind === 'call') {
    const alts = ctx.grammar.unary.filter((fn) => fn !== current.fn);
    const fn = alts[rng.nextInt(alts.length)];
    const next = replaceAt(node, pick.path, callNode(fn, current.arg));
    return accepts(ctx.grammar, next) ? next : null;
  }
  return null;
}

/** Replace one symbol leaf with another allowed name. */
export function mutateFeature(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const names = leafNames(ctx.grammar);
  if (names.length < 2) {
    return null;
  }
  const paths = collectPaths(node, (n) => n.kind === 'symbol');
  if (paths.length === 0) {
    return null;
  }
  const path = paths[rng.nextInt(paths.length)];
  const current = nodeAt(node, path);
  if (current.kind !== 'symbol') {
    return null;
  }
  const alts = names.filter((name) => name !== current.name);
  if (alts.length === 0) {
    return null;
  }
  const name = alts[rng.nextInt(alts.length)];
  const next = replaceAt(node, path, builder.symbol(name));
  return accepts(ctx.grammar, next) ? next : null;
}

type OpNode = Extract<ScalarNode, { kind: 'op' }>;

/** Rewrites one operator node with two or more arguments. */
function replaceMultiArgumentOp(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext,
  replacement: (current: OpNode) => ScalarNode
): ScalarNode | null {
  const paths = collectPaths(node, (n) => n.kind === 'op' && n.args.length >= 2);
  if (paths.length === 0) {
    return null;
  }
  const path = paths[rng.nextInt(paths.length)];
  const current = nodeAt(node, path);
  if (current.kind !== 'op' || current.args.length < 2) {
    return null;
  }
  const next = replaceAt(node, path, replacement(current));
  return accepts(ctx.grammar, next) ? next : null;
}

/** Swap two operands of one operator (the two operands when it is binary). */
export function swapOperands(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  return replaceMultiArgumentOp(node, rng, ctx, (c) => {
    const args = [...c.args];
    const first = args.length === 2 ? 0 : rng.nextInt(args.length);
    const second = args.length === 2 ? 1 : (first + 1 + rng.nextInt(args.length - 1)) % args.length;
    [args[first], args[second]] = [args[second]!, args[first]!];
    return { kind: 'op', op: c.op, args };
  });
}

/** Replace a subtree with an operator over it and new leaves, or with a unary call over it. */
export function addNode(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const paths = collectPaths(node, () => true);
  if (paths.length === 0) {
    return null;
  }
  const path = paths[rng.nextInt(paths.length)];
  const subtree = nodeAt(node, path);
  const operators = multiArgumentOperators(ctx.grammar);
  const useCall = ctx.grammar.unary.length > 0 && (operators.length === 0 || rng.next() < 0.5);
  let replacement: ScalarNode;
  if (useCall) {
    const fn = ctx.grammar.unary[rng.nextInt(ctx.grammar.unary.length)];
    replacement = callNode(fn, subtree);
  } else {
    if (operators.length === 0) {
      return null;
    }
    const op = operators[rng.nextInt(operators.length)]!;
    replacement = wrapInOperator(op, subtree, ctx.grammar, rng);
  }
  const next = replaceAt(node, path, replacement);
  return accepts(ctx.grammar, next) ? next : null;
}

/**
 * Insert an operator between a parent (an operator or a call) and one of
 * its children. A single-node tree has no parent edge and returns `null`.
 */
export function insertNode(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const operators = multiArgumentOperators(ctx.grammar);
  if (operators.length === 0) {
    return null;
  }
  const edges: { parentPath: Path; childIndex: number }[] = [];
  collectPaths(node, (n, path) => {
    childrenOf(n).forEach((_child, childIndex) => edges.push({ parentPath: path, childIndex }));
    return false;
  });
  if (edges.length === 0) {
    return null;
  }
  const edge = edges[rng.nextInt(edges.length)];
  const childPath = [...edge.parentPath, edge.childIndex];
  const child = nodeAt(node, childPath);
  const op = operators[rng.nextInt(operators.length)]!;
  const inner = wrapInOperator(op, child, ctx.grammar, rng);
  const next = replaceAt(node, childPath, inner);
  return accepts(ctx.grammar, next) ? next : null;
}

/**
 * Replace an operator (two or more arguments) with one of its children. A tree that is a single
 * node has no operator to delete and returns `null`.
 */
export function deleteNode(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  return replaceMultiArgumentOp(node, rng, ctx, (c) => c.args[rng.nextInt(c.args.length)]!);
}

function rotateAt(opNode: ScalarNode, side: 0 | 1): ScalarNode | null {
  if (opNode.kind !== 'op' || opNode.args.length !== 2) {
    return null;
  }
  const pivot = opNode.args[side];
  const other = opNode.args[1 - side];
  if (pivot.kind !== 'op' || pivot.args.length !== 2) {
    return null;
  }
  if (side === 0) {
    const inner = builder.op(opNode.op, [pivot.args[1], other]);
    return builder.op(pivot.op, [pivot.args[0], inner]);
  }
  const inner = builder.op(opNode.op, [other, pivot.args[0]]);
  return builder.op(pivot.op, [inner, pivot.args[1]]);
}

/** One left or right rotation at a nested binary node. */
export function rotateTree(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const paths = collectPaths(
    node,
    (n) =>
      n.kind === 'op' &&
      n.args.length === 2 &&
      ((n.args[0].kind === 'op' && n.args[0].args.length === 2) ||
        (n.args[1].kind === 'op' && n.args[1].args.length === 2))
  );
  if (paths.length === 0) {
    return null;
  }
  const path = paths[rng.nextInt(paths.length)];
  const current = nodeAt(node, path);
  if (current.kind !== 'op') {
    return null;
  }
  // The coin picks a direction; when only the other one is possible at this
  // node, that one is used instead of failing a mutation that has a valid result.
  const first = rng.next() < 0.5 ? 0 : 1;
  const rotated = rotateAt(current, first as 0 | 1) ?? rotateAt(current, first === 0 ? 1 : 0);
  if (rotated === null) {
    return null;
  }
  const next = replaceAt(node, path, rotated);
  return accepts(ctx.grammar, next) ? next : null;
}

function growRandomTree(grammar: ScalarGrammar, rng: SeededRng, maxSize: number): ScalarNode {
  const operators = multiArgumentOperators(grammar);
  function grow(remaining: number): ScalarNode {
    if (remaining <= 1) {
      return drawLeaf(grammar, rng);
    }
    const canUnary = grammar.unary.length > 0 && remaining >= 2;
    // An operator with k arguments needs at least k + 1 nodes.
    const fitting = operators.filter((op) => remaining > arityOf(op));
    const canOperator = fitting.length > 0;
    if (!canUnary && !canOperator) {
      return drawLeaf(grammar, rng);
    }
    if (canUnary && (!canOperator || rng.next() < 0.35)) {
      const fn = grammar.unary[rng.nextInt(grammar.unary.length)];
      return callNode(fn, grow(remaining - 1));
    }
    const op = fitting[rng.nextInt(fitting.length)]!;
    const args: ScalarNode[] = [];
    let left = remaining - 1;
    for (let others = arityOf(op) - 1; others > 0; others--) {
      const size = 1 + rng.nextInt(left - others);
      args.push(grow(size));
      left -= size;
    }
    args.push(grow(left));
    return builder.op(op, args);
  }
  const target = 1 + rng.nextInt(maxSize);
  let tree = grow(target);
  for (let attempt = 0; attempt < 32 && !accepts(grammar, tree); attempt++) {
    tree = grow(target);
  }
  return tree;
}

/** Replace the tree with a random grammar-constrained tree. */
export function randomizeTree(
  node: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  void node;
  if (!(ctx.grammar.maxSize >= 1)) {
    return null;
  }
  const next = growRandomTree(ctx.grammar, rng, Math.floor(ctx.grammar.maxSize));
  return accepts(ctx.grammar, next) ? next : null;
}

/** Fold numeric-only subtrees via {@link evaluateScalar}. */
export function simplifyConstants(node: ScalarNode): ScalarNode {
  return mapScalar(node, (n) => {
    if (n.kind !== 'op' && n.kind !== 'call') {
      return n;
    }
    let allNumbers = true;
    forEachLeaves(n, (leaf) => {
      if (leaf.kind !== 'number') {
        allNumbers = false;
      }
    });
    if (!allNumbers) {
      return n;
    }
    const size = countNodes(n);
    if (size <= 1) {
      return n;
    }
    try {
      const value = evaluateScalar(n, {});
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return n;
      }
      return builder.number(value);
    } catch {
      return n;
    }
  });
}

function forEachLeaves(node: ScalarNode, visit: (n: ScalarNode) => void): void {
  if (node.kind === 'number' || node.kind === 'symbol') {
    visit(node);
    return;
  }
  if (node.kind === 'call') {
    forEachLeaves(node.arg, visit);
    return;
  }
  for (const child of node.args) {
    forEachLeaves(child, visit);
  }
}

function countNodes(node: ScalarNode): number {
  if (node.kind === 'number' || node.kind === 'symbol') {
    return 1;
  }
  if (node.kind === 'call') {
    return 1 + countNodes(node.arg);
  }
  return 1 + node.args.reduce((s, c) => s + countNodes(c), 0);
}

/** Subtree crossover between two individuals. */
export function crossoverSubtrees(
  left: ScalarNode,
  right: ScalarNode,
  rng: SeededRng,
  ctx: ScalarMutationContext
): ScalarNode | null {
  const leftPaths = collectPaths(left, () => true);
  const rightPaths = collectPaths(right, () => true);
  if (leftPaths.length === 0 || rightPaths.length === 0) {
    return null;
  }
  const lp = leftPaths[rng.nextInt(leftPaths.length)];
  const donor = nodeAt(right, rightPaths[rng.nextInt(rightPaths.length)]);
  const next = replaceAt(left, lp, donor);
  return accepts(ctx.grammar, next) ? next : null;
}

/** Draw a mutation operator key from weighted defaults or overrides. */
export function drawMutationOperator(
  rng: SeededRng,
  weights: Readonly<Record<MutationWeightKey, number>> = DEFAULT_MUTATION_WEIGHTS
): MutationWeightKey {
  const sum = totalMutationWeight(weights);
  let u = rng.next() * sum;
  let lastPositive: MutationWeightKey = MUTATION_DRAW_ORDER[0];
  for (const key of MUTATION_DRAW_ORDER) {
    if (weights[key] === 0) {
      continue;
    }
    lastPositive = key;
    u -= weights[key];
    if (u < 0) {
      return key;
    }
  }
  // Rounding in the running subtraction can leave u at 0 after the last weight.
  return lastPositive;
}

function totalMutationWeight(weights: Readonly<Record<MutationWeightKey, number>>): number {
  let sum = 0;
  for (const key of MUTATION_DRAW_ORDER) {
    const w = weights[key];
    if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
      throw new RangeError(`mutation weight '${key}' must be a finite number >= 0, got ${w}`);
    }
    sum += w;
  }
  if (!(sum > 0)) {
    throw new RangeError('mutation weights must have a positive sum');
  }
  return sum;
}

/** The built-in mutation operators in draw order. */
export const MUTATION_OPERATORS: Readonly<Record<MutationWeightKey, ScalarMutationOperator>> = {
  rotateTree,
  addNode,
  deleteNode,
  mutateOperator,
  identity: identityMutation,
  swapOperands,
  mutateFeature,
  mutateConstant,
  insertNode,
  simplifyConstants: (node, _rng, _ctx) => simplifyConstants(node),
  randomizeTree,
};

/** Combine mutation operators with {@link DEFAULT_MUTATION_WEIGHTS}. */
export function weightedMutation(
  weights: Readonly<Record<MutationWeightKey, number>> = DEFAULT_MUTATION_WEIGHTS
): ScalarMutationOperator {
  totalMutationWeight(weights);
  return (node, rng, ctx) => {
    const key = drawMutationOperator(rng, weights);
    return MUTATION_OPERATORS[key](node, rng, ctx);
  };
}
