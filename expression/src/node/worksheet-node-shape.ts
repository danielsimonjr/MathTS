/**
 * The shape of the worksheet nodes. It is apart from the class (`WorksheetNode.ts`) so the
 * compiler can read a node without importing the class, which imports the compiler.
 *
 * @packageDocumentation
 */

import type { MathNode } from './Node.js';

/**
 * The construct a {@link WorksheetNode} stands for, with the children it holds in `args`:
 *
 * | kind | text | `args` |
 * |---|---|---|
 * | `program` | `program { a; b }` | the statements; they have a scope of their own |
 * | `block` | `{ a; b }` | the statements of a loop or a branch |
 * | `if` | `if c { a } else { b }` | condition, block, optional block |
 * | `for` | `for i ∈ 1..n { a }` | the values, the block; `name` is the variable |
 * | `while` | `while c { a }` | condition, block |
 * | `break`, `continue` | the keyword | none |
 * | `return` | `return x` | the optional value |
 * | `try` | `try { a } on error { b }` | the block, the fallback |
 * | `range` | `a..b`, `a, b..c` | start, optional next value, end |
 * | `element` | `x[i] := v` | the index, the value; `name` is the array |
 * | `global` | `x ≡ v`, `global x := v` | the definition |
 * | `symbolic` | `e → expand` | the expression, then the arguments of the directives |
 * | `prime` | `f''(x)` | the argument; `name` is the function, `order` the derivative order |
 */
export type WorksheetNodeKind =
  | 'program'
  | 'block'
  | 'if'
  | 'for'
  | 'while'
  | 'break'
  | 'continue'
  | 'return'
  | 'try'
  | 'range'
  | 'element'
  | 'global'
  | 'symbolic'
  | 'prime';

/** One step after `→`: a name such as `expand`, and how many of the node's `args` it takes. */
export interface SymbolicDirective {
  /** The operation: `simplify`, `expand`, `factor`, `solve`, ... */
  readonly name: string;
  /** Number of arguments. */
  readonly arity: number;
}

/** What a {@link WorksheetNode} holds besides its kind and its children. */
export interface WorksheetNodeDetail {
  /** The loop variable, the array of an element definition or the function of a derivative. */
  readonly name?: string;
  /** Order of the derivative that prime notation asks for. */
  readonly order?: number;
  /** The steps after `→`, in order. */
  readonly directives?: readonly SymbolicDirective[];
}

/** The public shape of a worksheet node. */
export interface WorksheetNodeShape extends WorksheetNodeDetail {
  readonly isWorksheetNode: true;
  readonly kind: WorksheetNodeKind;
  readonly args: readonly MathNode[];
}

/** True for a node that the worksheet syntax built. */
export function isWorksheetNode(node: unknown): node is MathNode & WorksheetNodeShape {
  return (
    typeof node === 'object' &&
    node !== null &&
    (node as { isWorksheetNode?: unknown }).isWorksheetNode === true
  );
}

/** Split the arguments of a `symbolic` node over its directives. */
export function directiveArguments(
  node: WorksheetNodeShape
): Array<{ name: string; args: MathNode[] }> {
  let at = 1;
  return (node.directives ?? []).map(({ name, arity }) => {
    const args = node.args.slice(at, at + arity);
    at += arity;
    return { name, args };
  });
}
