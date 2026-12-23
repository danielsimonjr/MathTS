/**
 * The syntax that `parse(text, { worksheet: true })` adds to the expression grammar.
 *
 * ```
 * statement  := 'global' definition | definition | loop | branch | jump | value
 * definition := target (':=' | '←' | '=') statement | target '≡' statement
 * target     := name | name '(' name, ... ')' | name '[' index ']'
 * value      := expression [',' expression] '..' expression | expression { '→' [step] }
 * loop       := 'for' name ('∈' | 'in') value block | 'while' expression block
 * branch     := 'if' expression block ['else' (block | branch)]
 *             | 'try' (block | statement) 'on error' (block | statement)
 * jump       := 'break' | 'continue' | 'return' [value]
 * block      := '{' statement { (newline | ';') statement } '}'
 * primary    := 'program' block | 'if' '(' condition, a, b ')' | name "'" ... '(' value ')'
 * ```
 *
 * The operators `x ∈ S` and `r∠φ` are calls of `elementOf` and `complexFromPolar`. `parse.ts` asks this
 * module for the tokens and rules above, and it stays out of the way when the option is off.
 *
 * @packageDocumentation
 */

import { isSymbolNode } from '../guards/is.js';
import { isAccessorTree, isFunctionTree, type MathNode } from '../node/Node.js';
import type { WorksheetNodeClass } from '../node/WorksheetNode.js';
import {
  isWorksheetNode,
  type SymbolicDirective,
  type WorksheetNodeKind,
} from '../node/worksheet-node-shape.js';
import { MAX_PARSE_NESTING } from '../sandbox/limits.js';
import { SYSTEM_VARIABLE_NAMES } from '../worksheet/system-variables.js';
import { TOKENTYPE, isAt, type NodeConstructor, type ParserState } from './parser-state.js';

/** The rules of `parse.ts` that the worksheet rules call back. */
export interface GrammarHost {
  getToken(state: ParserState): void;
  getTokenSkipNewline(state: ParserState): void;
  openParams(state: ParserState): void;
  closeParams(state: ParserState): void;
  /** An expression without a definition. */
  parseExpression(state: ParserState): MathNode;
  /** A statement: a definition, a keyword statement or an expression. */
  parseStatement(state: ParserState): MathNode;
  /** One operand of `..`: a sum. */
  parseSum(state: ParserState): MathNode;
  /** Calls and indexes after a primary. */
  parseAccessors(state: ParserState, node: MathNode): MathNode;
  syntaxError(state: ParserState, message: string): Error;
  AssignmentNode: NodeConstructor;
  ConditionalNode: NodeConstructor;
  FunctionAssignmentNode: NodeConstructor;
  FunctionNode: NodeConstructor;
  ParenthesisNode: NodeConstructor;
  SymbolNode: NodeConstructor;
  WorksheetNode: WorksheetNodeClass;
}

/** The rules that `parse.ts` calls in worksheet mode. */
export interface WorksheetGrammar {
  /** A statement; the whole of `parseAssignment` in worksheet mode. */
  statement(state: ParserState): MathNode;
  /** A primary that only the worksheet syntax has, or `undefined`. */
  primary(state: ParserState): MathNode | undefined;
  /** `f'(x)`: at the `'` after a name, or `undefined` when the quote is a transpose. */
  prime(state: ParserState, name: string): MathNode | undefined;
  /** `a..b`: the token is `..`. */
  range(state: ParserState, start: MathNode): MathNode;
  /** A call of a named function, for an operator sign. */
  call(name: string, args: MathNode[]): MathNode;
}

/** Signs of the worksheet that are delimiters, with the token each one gives. */
const SIGNS: Readonly<Record<string, string>> = /* @__PURE__ */ Object.freeze({
  '≡': '≡',
  '←': '←',
  '→': '→',
  '∠': '∠',
  '∈': '∈',
  '′': "'",
});

const OPERATOR_NAMES = '∑∏∫∂';

const KEYWORDS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'program',
  'for',
  'while',
  'if',
  'else',
  'break',
  'continue',
  'return',
  'try',
  'global',
  'on error',
]);

/** True for a word that the worksheet syntax reserves. */
export function isWorksheetKeyword(token: string): boolean {
  return KEYWORDS.has(token);
}

/** Read a token that starts with a worksheet sign; false when there is none at this position. */
export function readWorksheetSign(state: ParserState): boolean {
  const c = state.expression.charAt(state.index);
  const pair = c + state.expression.charAt(state.index + 1);
  if (pair === ':=' || pair === '..') {
    state.token = pair;
    state.tokenType = TOKENTYPE.DELIMITER;
  } else if (Object.hasOwn(SIGNS, c)) {
    state.token = SIGNS[c] as string;
    state.tokenType = TOKENTYPE.DELIMITER;
    state.index++;
    return true;
  } else if (c !== '' && OPERATOR_NAMES.includes(c)) {
    state.token = c;
    state.tokenType = TOKENTYPE.SYMBOL;
  } else {
    return false;
  }
  state.index += state.token.length;
  return true;
}

/** Turn a word that was read as a name into a keyword token, where it is one. */
export function readWorksheetKeyword(state: ParserState): void {
  if (state.token === 'on') {
    const rest = /^[ \t]+error(?![\p{L}\p{N}_])/u.exec(state.expression.slice(state.index));
    if (rest === null) return;
    state.index += rest[0].length;
    state.token = 'on error';
  }
  if (KEYWORDS.has(state.token)) state.tokenType = TOKENTYPE.DELIMITER;
}

const DEFINITION_SIGNS: ReadonlySet<string> = /* @__PURE__ */ new Set([':=', '←', '=', '≡']);
const STATEMENT_KEYWORDS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'for',
  'while',
  'if',
  'break',
  'continue',
  'return',
  'try',
]);
/** Tokens after which a statement or a value is complete. */
const ENDINGS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  '',
  '\n',
  ';',
  ')',
  ']',
  '}',
  ',',
  'on error',
]);

/** Build the worksheet rules over the rules of one parser. */
export function createWorksheetGrammar(host: GrammarHost): WorksheetGrammar {
  const { WorksheetNode } = host;
  const call = (name: string, args: MathNode[]): MathNode =>
    new host.FunctionNode(new host.SymbolNode(name), args);

  /** Move past newlines when the token after them is `word`; the state stays as it is if not. */
  function skipTo(state: ParserState, word: string): boolean {
    if (state.token === '\n') {
      const before = { ...state };
      host.getTokenSkipNewline(state);
      if (state.token !== word) Object.assign(state, before);
    }
    return state.token === word;
  }

  /** `{ a; b }`. Inside it a newline ends a statement, whatever brackets are around the block. */
  function block(state: ParserState, kind: 'block' | 'program' = 'block'): MathNode {
    if (state.token !== '{') throw host.syntaxError(state, 'Block { ... } expected');
    const { nestingLevel, conditionalLevel, outerNesting } = state;
    if (outerNesting + nestingLevel >= MAX_PARSE_NESTING) {
      throw host.syntaxError(state, 'expression exceeds nesting limit');
    }
    state.outerNesting = outerNesting + nestingLevel + 1;
    state.nestingLevel = 0;
    state.conditionalLevel = null;
    host.getToken(state);
    const statements: MathNode[] = [];
    while (!isAt(state, '}')) {
      if (isAt(state, '\n', ';')) {
        host.getToken(state);
        continue;
      }
      statements.push(host.parseStatement(state));
      if (!isAt(state, '\n', ';', '}')) {
        throw host.syntaxError(state, 'New line, ; or } expected after a statement');
      }
    }
    Object.assign(state, { nestingLevel, conditionalLevel, outerNesting });
    host.getToken(state);
    return new WorksheetNode(kind, statements);
  }

  /** Parse with the counters of a program: `return` is allowed and no loop is open. */
  function inProgram<T>(state: ParserState, depth: number, rule: () => T): T {
    const { programDepth, loopDepth } = state;
    state.programDepth = depth;
    state.loopDepth = 0;
    const result = rule();
    state.programDepth = programDepth;
    state.loopDepth = loopDepth;
    return result;
  }

  function loopBody(state: ParserState): MathNode {
    state.loopDepth++;
    const body = block(state);
    state.loopDepth--;
    return body;
  }

  /** Make `node` the next primary: the expression rules then go on from it. */
  function putBack(state: ParserState, node: MathNode): void {
    state.operand = { node, token: state.token, tokenType: state.tokenType };
    state.token = '(';
    state.tokenType = TOKENTYPE.DELIMITER;
  }

  /** `(condition)` or `(condition, a, b)`, at its bracket. The second is a complete value. */
  function condition(state: ParserState): { node: MathNode; isValue: boolean } {
    host.openParams(state);
    host.getToken(state);
    const parts = [host.parseStatement(state)];
    while (state.token === ',') {
      host.getToken(state);
      parts.push(host.parseStatement(state));
    }
    if (state.token !== ')') throw host.syntaxError(state, 'Parenthesis ) expected');
    host.closeParams(state);
    if (parts.length !== 1 && parts.length !== 3) {
      throw host.syntaxError(state, 'if(condition, a, b) takes three arguments');
    }
    host.getToken(state);
    const isValue = parts.length === 3;
    const inner = isValue ? new host.ConditionalNode(...parts) : parts[0];
    return { node: new host.ParenthesisNode(inner), isValue };
  }

  /** The blocks of an `if` whose condition starts at the current token. */
  function branches(state: ParserState): MathNode {
    const args = [host.parseExpression(state), block(state)];
    if (skipTo(state, 'else')) {
      host.getToken(state);
      if ((state.token as string) === 'if') {
        host.getToken(state);
        args.push(new WorksheetNode('block', [branches(state)]));
      } else {
        args.push(block(state));
      }
    }
    return new WorksheetNode('if', args);
  }

  /** A block, or one statement without braces. */
  function blockOrStatement(state: ParserState): MathNode {
    return state.token === '{'
      ? block(state)
      : new WorksheetNode('block', [host.parseStatement(state)]);
  }

  /** `a..b` or `a, b..c`; the comma form only where no bracket gives the comma a meaning. */
  function values(state: ParserState): MathNode {
    const first = host.parseExpression(state);
    if (state.token !== ',' || state.nestingLevel !== 0) return first;
    host.getToken(state);
    const rest = host.parseExpression(state);
    if (!isWorksheetNode(rest) || rest.kind !== 'range' || rest.args.length !== 2) {
      throw host.syntaxError(state, 'Range a, b..c expected');
    }
    return new WorksheetNode('range', [first, ...rest.args]);
  }

  /** The steps after `→`: `expand`, `solve(x)`, or `solve, x` as Mathcad writes it. */
  function symbolic(state: ParserState, expression: MathNode): MathNode {
    const args: MathNode[] = [expression];
    const directives: SymbolicDirective[] = [];
    while (state.token === '→') {
      host.getToken(state);
      if (ENDINGS.has(state.token)) break;
      if (state.tokenType !== TOKENTYPE.SYMBOL) {
        throw host.syntaxError(state, 'Name of a symbolic operation expected after →');
      }
      const name = state.token;
      const before = args.length;
      host.getToken(state);
      if ((state.token as string) === '(') {
        host.openParams(state);
        host.getToken(state);
        while ((state.token as string) !== ')') {
          args.push(host.parseStatement(state));
          if ((state.token as string) === ',') host.getToken(state);
          else if ((state.token as string) !== ')') {
            throw host.syntaxError(state, 'Parenthesis ) expected');
          }
        }
        host.closeParams(state);
        host.getToken(state);
      } else {
        while ((state.token as string) === ',' && state.nestingLevel === 0) {
          host.getToken(state);
          const value = host.parseExpression(state);
          if ((state.token as string) === '=') {
            host.getToken(state);
            args.push(new host.AssignmentNode(value, host.parseExpression(state)));
          } else {
            args.push(value);
          }
        }
      }
      directives.push({ name, arity: args.length - before });
    }
    return new WorksheetNode('symbolic', args, { directives });
  }

  /** A definition, at the sign after its target. */
  function definition(state: ParserState, target: MathNode): MathNode {
    const sign = state.token;
    if (sign === '≡' && !isTopLevel(state)) {
      throw host.syntaxError(state, 'A global definition must stand on its own, outside a program');
    }
    const after = { ...state };
    host.getToken(state);
    // `x =` with nothing after it asks for the value, as in Mathcad.
    if (sign === '=' && ENDINGS.has(state.token)) return target;
    Object.assign(state, after);
    const wrap = (node: MathNode): MathNode =>
      sign === '≡' ? new WorksheetNode('global', [node]) : node;

    if (isSymbolNode(target)) {
      if (state.programDepth > 0 && SYSTEM_VARIABLE_NAMES.has(target.name)) {
        throw host.syntaxError(state, `A program cannot change ${target.name}`);
      }
      host.getTokenSkipNewline(state);
      return wrap(
        new host.AssignmentNode(new host.SymbolNode(target.name), host.parseStatement(state))
      );
    }
    if (isAccessorTree(target) && !target.optionalChaining && isSymbolNode(target.object)) {
      const index = target.index as MathNode & { isObjectProperty?(): boolean };
      if (index.isObjectProperty?.() !== true) {
        const { name } = target.object;
        host.getTokenSkipNewline(state);
        return wrap(new WorksheetNode('element', [index, host.parseStatement(state)], { name }));
      }
    }
    if (isFunctionTree(target) && isSymbolNode(target.fn) && target.args.every(isSymbolNode)) {
      const { name } = target.fn;
      const params = target.args.flatMap((arg) => (isSymbolNode(arg) ? [arg.name] : []));
      host.getTokenSkipNewline(state);
      // The body runs when the function is called, so it is outside the program around it.
      const body = inProgram(state, 0, () => host.parseStatement(state));
      return wrap(new host.FunctionAssignmentNode(name, params, body));
    }
    throw host.syntaxError(state, `Invalid left hand side of the definition ${sign}`);
  }

  /** True at a statement of the worksheet itself, not of a program or inside an expression. */
  function isTopLevel(state: ParserState): boolean {
    return state.recursionDepth === 1 && state.outerNesting + state.nestingLevel === 0;
  }

  /** A statement that starts with a keyword; the token is that keyword. */
  function keywordStatement(state: ParserState): MathNode {
    const keyword = state.token as WorksheetNodeKind;
    const needs = (depth: number, where: string): void => {
      if (depth === 0) throw host.syntaxError(state, `${keyword} must be inside a ${where}`);
    };
    switch (keyword) {
      case 'for': {
        host.getToken(state);
        if (state.tokenType !== TOKENTYPE.SYMBOL) {
          throw host.syntaxError(state, 'Loop variable expected after for');
        }
        const name = state.token;
        host.getToken(state);
        if ((state.token as string) !== '∈' && (state.token as string) !== 'in') {
          throw host.syntaxError(state, '∈ or in expected after the loop variable');
        }
        host.getToken(state);
        const range = values(state);
        return new WorksheetNode('for', [range, loopBody(state)], { name });
      }
      case 'while': {
        host.getToken(state);
        const test = host.parseExpression(state);
        return new WorksheetNode('while', [test, loopBody(state)]);
      }
      case 'try': {
        host.getToken(state);
        const attempt = blockOrStatement(state);
        if (!skipTo(state, 'on error')) {
          throw host.syntaxError(state, 'on error expected after the statements of try');
        }
        host.getTokenSkipNewline(state);
        return new WorksheetNode('try', [attempt, blockOrStatement(state)]);
      }
      case 'break':
      case 'continue':
        needs(state.loopDepth, 'loop');
        host.getToken(state);
        return new WorksheetNode(keyword, []);
      case 'return':
        needs(state.programDepth, 'program');
        host.getToken(state);
        return new WorksheetNode(
          'return',
          ENDINGS.has(state.token) ? [] : [host.parseStatement(state)]
        );
      default:
        return branches(state);
    }
  }

  /** An expression with what may follow it: a definition sign, `, b..c` or `→`. */
  function expressionStatement(state: ParserState): MathNode {
    const node = state.nestingLevel === 0 ? values(state) : host.parseExpression(state);
    if (state.token === '→') return symbolic(state, node);
    return DEFINITION_SIGNS.has(state.token) ? definition(state, node) : node;
  }

  function statement(state: ParserState): MathNode {
    if (state.tokenType !== TOKENTYPE.DELIMITER || state.operand !== null) {
      return expressionStatement(state);
    }
    if (state.token === 'global') {
      if (!isTopLevel(state)) {
        throw host.syntaxError(state, 'global must stand on its own, outside a program');
      }
      host.getToken(state);
      const node = expressionStatement(state);
      const { isAssignmentNode, isFunctionAssignmentNode } = node as MathNode & {
        isAssignmentNode?: boolean;
        isFunctionAssignmentNode?: boolean;
      };
      const isElement = isWorksheetNode(node) && node.kind === 'element';
      if (isAssignmentNode !== true && isFunctionAssignmentNode !== true && !isElement) {
        throw host.syntaxError(state, 'Definition expected after global');
      }
      return new WorksheetNode('global', [node]);
    }
    if (!STATEMENT_KEYWORDS.has(state.token)) return expressionStatement(state);
    if (state.token === 'if') {
      const before = { ...state };
      host.getToken(state);
      if ((state.token as string) === '(') {
        const { node, isValue } = condition(state);
        putBack(state, node);
        if (isValue) return expressionStatement(state);
        return state.programDepth > 0
          ? branches(state)
          : new WorksheetNode('program', [inProgram(state, 1, () => branches(state))]);
      }
      Object.assign(state, before);
      const rule = (): MathNode => {
        host.getToken(state);
        return branches(state);
      };
      return state.programDepth > 0
        ? rule()
        : new WorksheetNode('program', [inProgram(state, 1, rule)]);
    }
    if (state.programDepth > 0) return keywordStatement(state);
    if (state.token === 'return' || state.token === 'break' || state.token === 'continue') {
      return keywordStatement(state);
    }
    return new WorksheetNode('program', [inProgram(state, 1, () => keywordStatement(state))]);
  }

  return {
    statement,
    call,
    primary(state) {
      if (state.operand !== null) {
        const { node, token, tokenType } = state.operand;
        Object.assign(state, { token, tokenType, operand: null });
        return host.parseAccessors(state, node);
      }
      if (state.tokenType !== TOKENTYPE.DELIMITER) return undefined;
      if (state.token === 'program') {
        host.getToken(state);
        return inProgram(state, state.programDepth + 1, () => block(state, 'program'));
      }
      if (state.token === 'if') {
        host.getToken(state);
        if ((state.token as string) === '(') {
          const { node, isValue } = condition(state);
          if (isValue) return host.parseAccessors(state, node);
        }
        throw host.syntaxError(state, 'Inside an expression, write if(condition, a, b)');
      }
      return undefined;
    },
    prime(state, name) {
      const before = { ...state };
      let order = 0;
      while (state.token === "'") {
        order++;
        host.getToken(state);
      }
      if (state.token !== '(') {
        Object.assign(state, before);
        return undefined;
      }
      host.openParams(state);
      host.getToken(state);
      const argument = host.parseStatement(state);
      if ((state.token as string) !== ')') {
        throw host.syntaxError(state, 'Parenthesis ) expected: a derivative takes one argument');
      }
      host.closeParams(state);
      host.getToken(state);
      return new WorksheetNode('prime', [argument], { name, order });
    },
    range(state, start) {
      host.getTokenSkipNewline(state);
      return new WorksheetNode('range', [start, host.parseSum(state)]);
    },
  };
}
