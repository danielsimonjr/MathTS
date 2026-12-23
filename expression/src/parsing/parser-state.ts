/**
 * The state that one `parse` call carries through the tokenizer and the grammar rules.
 *
 * It is a module of its own because the worksheet rules (`worksheet-grammar.ts`) share it with
 * the main grammar (`parse.ts`).
 *
 * @packageDocumentation
 */

import type { MathNode } from '../node/Node.js';

/** An AST node constructor injected as a factory dependency. The mathjs node
 *  constructors accept heterogeneous positional args and all yield a MathNode. */
export type NodeConstructor = new (...args: unknown[]) => MathNode;

/** The kind of the current token. */
export enum TOKENTYPE {
  NULL = 0,
  DELIMITER = 1,
  NUMBER = 2,
  SYMBOL = 3,
  UNKNOWN = 4,
}

/** The tokenizer position, the current token and the nesting counters of one parse. */
export interface ParserState {
  extraNodes: Record<string, NodeConstructor>;
  expression: string;
  comment: string;
  index: number;
  token: string;
  tokenType: TOKENTYPE;
  nestingLevel: number;
  conditionalLevel: number | null;
  recursionDepth: number;
  /** The worksheet syntax is on (`parse(text, { worksheet: true })`). */
  worksheet: boolean;
  /** Bracket levels outside the current program block; the block itself starts again at 0. */
  outerNesting: number;
  /** Loops around the current statement, up to the enclosing program: `break` needs one. */
  loopDepth: number;
  /** Programs around the current statement: `return` needs one. */
  programDepth: number;
  /** An operand that a statement rule has read already, with the token that follows it. */
  operand: { node: MathNode; token: string; tokenType: TOKENTYPE } | null;
}

/** True when the token is one of `tokens`. A call, unlike `===`, does not fix the token's type. */
export function isAt(state: ParserState, ...tokens: readonly string[]): boolean {
  return tokens.includes(state.token);
}
