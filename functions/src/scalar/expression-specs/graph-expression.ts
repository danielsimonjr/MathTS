/**
 * Expressions with shared subexpressions (SymbolicRegression.jl `GraphNode`).
 *
 * @packageDocumentation
 */

import {
  enumerateScalars,
  forEachScalar,
  mapScalar,
  scalarGrammarAccepts,
  scalarTuple,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import { scalarToEquationString } from '../scalar-export.js';
import {
  createBreakConnectionMutation,
  createFormConnectionMutation,
  type BreakConnectionMutation,
  type FormConnectionMutation,
} from '../scalar-extensions.js';
import { crossoverSubtrees, type ScalarMutationContext } from '../scalar-mutate.js';
import {
  AbstractExpressionSpec,
  genotypeParts,
  mapTuple,
  type ExpressionSpecContext,
  type GenotypeMutation,
  type ScalarExpressionView,
  type ScalarGenotype,
} from './abstract-expression-spec.js';

/** Options of {@link GraphExpressionSpec}. */
export interface GraphExpressionOptions {
  /** Makes two places of the expression use one subexpression. Default weight 0.5. */
  readonly formConnection?: FormConnectionMutation;
  /** Gives one place its own copy of a shared subexpression. Default weight 0.1. */
  readonly breakConnection?: BreakConnectionMutation;
  /** Largest size of the tree without sharing, which can grow exponentially. Default 1000. */
  readonly maxExpandedSize?: number;
}

const refName = (index: number): string => `#s${index}`;

/** Index of a shared part, or -1 for another node. Part 0 is the root and has no name. */
function refIndex(node: ScalarNode): number {
  const match = node.kind === 'symbol' ? /^#s([1-9]\d*)$/.exec(node.name) : null;
  return match === null ? -1 : Number(match[1]);
}

function childrenOf(node: ScalarNode): readonly ScalarNode[] {
  if (node.kind === 'call') return [node.arg];
  return node.kind === 'op' ? node.args : [];
}

function countRefs(node: ScalarNode): number {
  let count = 0;
  forEachScalar(node, (n) => {
    if (refIndex(n) > 0) count += 1;
  });
  return count;
}

/** `tree` with each shared part replaced through `value`. */
function resolve(tree: ScalarNode, value: (index: number) => ScalarNode): ScalarNode {
  return mapScalar(tree, (node) => {
    const index = refIndex(node);
    return index < 0 ? node : value(index);
  });
}

/** Size of the tree without sharing, or `Infinity` above `limit` or for a cycle. */
function expandedSize(parts: readonly ScalarNode[], limit: number): number {
  const sizes = new Array<number | undefined>(parts.length);
  const open = new Set<number>();
  const sizeOf = (index: number): number => {
    const known = sizes[index];
    if (known !== undefined) return known;
    if (open.has(index) || parts[index] === undefined) return Infinity;
    open.add(index);
    let size = 0;
    forEachScalar(parts[index], (node) => {
      const ref = refIndex(node);
      size += ref < 0 ? 1 : sizeOf(ref);
    });
    open.delete(index);
    if (size > limit) size = Infinity;
    sizes[index] = size;
    return size;
  };
  return sizeOf(0);
}

/** The tree without sharing. The parts must not contain a cycle. */
export function expandGraph(genotype: ScalarNode): ScalarNode {
  const parts = genotypeParts(genotype);
  const done = new Map<number, ScalarNode>();
  const body = (index: number): ScalarNode => {
    let tree = done.get(index);
    if (tree === undefined) {
      tree = resolve(parts[index]!, body);
      done.set(index, tree);
    }
    return tree;
  };
  return body(0);
}

/**
 * The same graph in its normal form: a part that is used once, or that is a leaf, is
 * put back in place, unused parts are dropped, and the others are numbered in the order
 * of their first use.
 */
export function normalizeGraph(parts: readonly ScalarNode[]): ScalarNode {
  const uses = new Array<number>(parts.length).fill(0);
  const visited = new Set<number>();
  const count = (index: number): void => {
    if (visited.has(index)) return;
    visited.add(index);
    forEachScalar(parts[index]!, (node) => {
      const ref = refIndex(node);
      if (ref > 0) {
        uses[ref]! += 1;
        count(ref);
      }
    });
  };
  count(0);
  const isShared = (index: number): boolean =>
    uses[index]! > 1 && childrenOf(parts[index]!).length > 0;
  const numbers = new Map<number, number>();
  const out: ScalarNode[] = [];
  const emit = (index: number): ScalarNode =>
    resolve(parts[index]!, (ref) => {
      if (!isShared(ref)) return emit(ref);
      let number = numbers.get(ref);
      if (number === undefined) {
        number = numbers.size + 1;
        numbers.set(ref, number);
        out[number] = parts[ref]!;
        out[number] = emit(ref);
      }
      return { kind: 'symbol', name: refName(number) };
    });
  out[0] = emit(0);
  return scalarTuple(out);
}

interface Place {
  readonly part: number;
  readonly node: ScalarNode;
}

function places(parts: readonly ScalarNode[]): Place[] {
  const out: Place[] = [];
  parts.forEach((tree, part) => forEachScalar(tree, (node) => out.push({ part, node })));
  return out;
}

/** `tree` with child `index` of the node object `parent` replaced. */
function replaceChild(
  tree: ScalarNode,
  parent: ScalarNode,
  index: number,
  child: ScalarNode
): ScalarNode {
  if (tree === parent) {
    if (tree.kind === 'call') return { ...tree, arg: child };
    if (tree.kind === 'op') {
      return { ...tree, args: tree.args.map((arg, i) => (i === index ? child : arg)) };
    }
    return tree;
  }
  if (tree.kind === 'call') {
    const arg = replaceChild(tree.arg, parent, index, child);
    return arg === tree.arg ? tree : { ...tree, arg };
  }
  if (tree.kind !== 'op') return tree;
  const args = tree.args.map((arg) => replaceChild(arg, parent, index, child));
  return args.every((arg, i) => arg === tree.args[i]) ? tree : { ...tree, args };
}

/** A copy whose nodes are all different objects, so a node object is one place. */
function withOwnNodes(node: ScalarNode): ScalarNode {
  if (node.kind === 'call') return { ...node, arg: withOwnNodes(node.arg) };
  if (node.kind === 'op') return { ...node, args: node.args.map(withOwnNodes) };
  return { ...node };
}

function contains(tree: ScalarNode, wanted: ScalarNode, parts: readonly ScalarNode[]): boolean {
  if (tree === wanted) return true;
  const ref = refIndex(tree);
  if (ref > 0) return contains(parts[ref]!, wanted, parts);
  return childrenOf(tree).some((child) => contains(child, wanted, parts));
}

/** SymbolicRegression.jl draws ten pairs before it gives up. */
const PAIR_ATTEMPTS = 10;

/**
 * Points a random operand at another node of the graph, which is shared from then on.
 * `null` for a graph under five nodes, or when every drawn pair would form a cycle.
 */
export function formConnection(genotype: ScalarNode, rng: SeededRng): ScalarNode | null {
  const parts = genotypeParts(genotype).map(withOwnNodes);
  const all = places(parts).filter(({ node }) => refIndex(node) < 0);
  if (all.length < 5) return null;
  const parents = all.filter(({ node }) => childrenOf(node).length > 0);
  const targets = all.filter(({ node }) => node !== parts[0]);
  if (parents.length === 0) return null;
  for (let attempt = 0; attempt < PAIR_ATTEMPTS; attempt += 1) {
    const parent = parents[rng.nextInt(parents.length)]!;
    const target = targets[rng.nextInt(targets.length)]!;
    if (contains(target.node, parent.node, parts)) continue;
    const operand = rng.nextInt(childrenOf(parent.node).length);
    let shared = parts.indexOf(target.node);
    const next = parts.slice();
    const ref = (): ScalarNode => ({ kind: 'symbol', name: refName(shared) });
    next[parent.part] = replaceChild(
      next[parent.part]!,
      parent.node,
      operand,
      shared > 0 ? ref() : { kind: 'symbol', name: refName((shared = parts.length)) }
    );
    if (shared === parts.length) {
      // Give the target a name, and use the name in its old place, if that is still there.
      const old = places(next).find(({ node }) => childrenOf(node).includes(target.node));
      if (old !== undefined) {
        const at = childrenOf(old.node).indexOf(target.node);
        next[old.part] = replaceChild(next[old.part]!, old.node, at, ref());
      }
      next.push(target.node);
    }
    return normalizeGraph(next);
  }
  return null;
}

/**
 * Gives a random use of a shared subexpression its own copy. With `clone` false the use
 * becomes a leaf instead. `null` when nothing is shared.
 */
export function breakConnection(
  genotype: ScalarNode,
  rng: SeededRng,
  leaf?: ScalarNode
): ScalarNode | null {
  const parts = genotypeParts(genotype).map(withOwnNodes);
  const uses = places(parts).flatMap(({ part, node }) =>
    childrenOf(node).flatMap((child, operand) =>
      refIndex(child) > 0 ? [{ part, node, operand, ref: refIndex(child) }] : []
    )
  );
  if (uses.length === 0) return null;
  const use = uses[rng.nextInt(uses.length)]!;
  const next = parts.slice();
  if (leaf !== undefined) {
    next[use.part] = replaceChild(next[use.part]!, use.node, use.operand, leaf);
    return normalizeGraph(next);
  }
  // The copy keeps its own sharing: every part that it reaches is copied once.
  const copies = new Map<number, number>();
  const copy = (index: number): number => {
    let at = copies.get(index);
    if (at === undefined) {
      at = next.length;
      copies.set(index, at);
      next.push(parts[index]!);
      next[at] = resolve(parts[index]!, (ref) => ({ kind: 'symbol', name: refName(copy(ref)) }));
    }
    return at;
  };
  const name = refName(copy(use.ref));
  next[use.part] = replaceChild(next[use.part]!, use.node, use.operand, { kind: 'symbol', name });
  return normalizeGraph(next);
}

/**
 * Lets an expression use one subexpression in several places. A shared part counts once
 * in the complexity and in `grammar.maxSize`, and it is evaluated once. Two extra
 * mutations form and break connections.
 *
 * Results are ordinary trees; the view of a result (`expressions` of the search result)
 * names the shared parts.
 *
 * @example
 * ```ts
 * import { GraphExpressionSpec, createFormConnectionMutation } from '@danielsimonjr/mathts-functions';
 * const spec = new GraphExpressionSpec({ formConnection: createFormConnectionMutation(1) });
 * spec.kind; // 'graph'
 * ```
 */
export class GraphExpressionSpec extends AbstractExpressionSpec {
  readonly kind = 'graph';
  readonly formConnection: FormConnectionMutation;
  readonly breakConnection: BreakConnectionMutation;
  readonly maxExpandedSize: number;

  constructor(options: GraphExpressionOptions = {}) {
    super();
    if (options === null || typeof options !== 'object') {
      throw new TypeError('GraphExpressionSpec: options must be an object');
    }
    this.formConnection = options.formConnection ?? createFormConnectionMutation(0.5);
    this.breakConnection = options.breakConnection ?? createBreakConnectionMutation(0.1);
    this.maxExpandedSize = options.maxExpandedSize ?? 1000;
    if (!Number.isInteger(this.maxExpandedSize) || this.maxExpandedSize < 1) {
      throw new RangeError(
        `GraphExpressionSpec: maxExpandedSize must be an integer >= 1, got ${this.maxExpandedSize}`
      );
    }
  }

  /**
   * A graph as one node, for the `seeds` option of a search. `root` and the parts use
   * `shared[i]` as the symbol `#s` followed by `i + 1`.
   *
   * @throws RangeError when a name has no part or the parts form a cycle.
   */
  seed(root: ScalarNode, shared: readonly ScalarNode[] = []): ScalarNode {
    const parts = [root, ...shared];
    if (expandedSize(parts, this.maxExpandedSize) === Infinity) {
      throw new RangeError(
        'GraphExpressionSpec.seed: unknown part, a cycle, or a tree above maxExpandedSize'
      );
    }
    return normalizeGraph(topological(parts));
  }

  createGenotype(_context: ExpressionSpecContext): ScalarGenotype {
    return new GraphGenotype(this);
  }
}

class GraphGenotype implements ScalarGenotype {
  readonly mutations: readonly GenotypeMutation[];
  private readonly maxExpandedSize: number;
  private readonly maxShared: number;

  constructor(spec: GraphExpressionSpec) {
    this.maxExpandedSize = spec.maxExpandedSize;
    this.maxShared = spec.formConnection.maxSharedNodes ?? Infinity;
    this.mutations = [
      {
        name: 'formConnection',
        weight: spec.formConnection.weight,
        apply: (genotype, rng, context) => this.checked(formConnection(genotype, rng), context),
      },
      {
        name: 'breakConnection',
        weight: spec.breakConnection.weight,
        apply: (genotype, rng, context) => {
          const { variables } = context.grammar;
          const leaf: ScalarNode | undefined = spec.breakConnection.cloneSubtree
            ? undefined
            : { kind: 'symbol', name: variables[rng.nextInt(variables.length)]! };
          return this.checked(breakConnection(genotype, rng, leaf), context);
        },
      },
    ];
  }

  private checked(genotype: ScalarNode | null, context: ScalarMutationContext): ScalarNode | null {
    return genotype !== null && this.accepts(genotype, context.grammar) ? genotype : null;
  }

  expand(genotype: ScalarNode): ScalarNode {
    return expandGraph(genotype);
  }

  accepts(genotype: ScalarNode, grammar: ScalarGrammar): boolean {
    const parts = genotypeParts(genotype);
    if (parts.length - 1 > this.maxShared) return false;
    if (expandedSize(parts, this.maxExpandedSize) === Infinity) return false;
    let size = 0;
    for (const { node } of places(parts)) if (refIndex(node) < 0) size += 1;
    // Depth, nesting and argument limits hold for the tree without sharing.
    return (
      size <= grammar.maxSize &&
      scalarGrammarAccepts({ ...grammar, maxSize: Infinity }, expandGraph(genotype))
    );
  }

  *enumerate(grammar: ScalarGrammar, limit: number): Generator<ScalarNode> {
    for (const tree of enumerateScalars(grammar, { maxCandidates: limit })) {
      yield scalarTuple([tree]);
    }
  }

  /** Part `index` may use the parts after it, so no mutation can form a cycle. */
  private partContext(
    context: ScalarMutationContext,
    index: number,
    count: number
  ): ScalarMutationContext {
    const refs = Array.from({ length: count - index - 1 }, (_, i) => refName(index + 1 + i));
    const { grammar } = context;
    return refs.length === 0
      ? context
      : { ...context, grammar: { ...grammar, variables: [...grammar.variables, ...refs] } };
  }

  mutate: ScalarGenotype['mutate'] = (operator, genotype, rng, context) => {
    const parts = topological(genotypeParts(genotype));
    const index = parts.length === 1 ? 0 : rng.nextInt(parts.length);
    const next = operator(parts[index]!, rng, this.partContext(context, index, parts.length));
    if (next === null) return null;
    return this.checked(
      normalizeGraph(parts.map((part, i) => (i === index ? next : part))),
      context
    );
  };

  /** Exchanges subtrees of the roots; the donor brings the parts that it uses. */
  crossover: ScalarGenotype['crossover'] = (left, right, rng, context) => {
    const mine = genotypeParts(left);
    const theirs = genotypeParts(right);
    const shift = mine.length - 1;
    const donor = theirs.map((part) =>
      resolve(part, (ref) => ({ kind: 'symbol', name: refName(ref + shift) }))
    );
    const refs = Array.from({ length: shift + theirs.length - 1 }, (_, i) => refName(i + 1));
    const root = crossoverSubtrees(mine[0]!, donor[0]!, rng, {
      ...context,
      grammar: { ...context.grammar, variables: [...context.grammar.variables, ...refs] },
    });
    return root === null
      ? null
      : this.checked(normalizeGraph([root, ...mine.slice(1), ...donor.slice(1)]), context);
  };

  /** Every part once; a use of a part costs nothing. */
  complexity(genotype: ScalarNode, ofTree: (tree: ScalarNode) => number): number {
    return genotypeParts(genotype).reduce((sum, part) => {
      const free = countRefs(part);
      const use = free === 0 ? 0 : ofTree({ kind: 'symbol', name: refName(1) });
      return sum + ofTree(part) - free * use;
    }, 0);
  }

  map(genotype: ScalarNode, rewrite: (tree: ScalarNode) => ScalarNode): ScalarNode {
    return normalizeGraph(genotypeParts(mapTuple(genotype, rewrite)));
  }

  view(genotype: ScalarNode): ScalarExpressionView {
    const parts = genotypeParts(genotype);
    const label = (index: number): string => (index === 0 ? 'root' : refName(index));
    const components = Object.fromEntries(
      parts.map((part, i) => [
        label(i),
        resolve(part, (ref) => ({ kind: 'symbol', name: label(ref) })),
      ])
    );
    return {
      components,
      parameters: {},
      tree: expandGraph(genotype),
      toString: () =>
        parts
          .map((_, i) => `${label(i)} = ${scalarToEquationString(components[label(i)]!)}`)
          .reverse()
          .join('; '),
    };
  }
}

/** The parts renumbered so that each one uses only parts after it. */
function topological(parts: readonly ScalarNode[]): readonly ScalarNode[] {
  const order: number[] = [];
  const seen = new Set<number>();
  const visit = (index: number): void => {
    if (seen.has(index)) return;
    seen.add(index);
    forEachScalar(parts[index]!, (node) => {
      const ref = refIndex(node);
      if (ref > 0) visit(ref);
    });
    order.push(index);
  };
  visit(0);
  order.reverse();
  return order.map((index) =>
    resolve(parts[index]!, (ref) => ({ kind: 'symbol', name: refName(order.indexOf(ref)) }))
  );
}
