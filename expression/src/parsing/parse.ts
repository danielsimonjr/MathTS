import { factory } from '../factory/factory.js';
import { isConstantNode, isSymbolNode, rule2Node } from '../guards/is.js';
import {
  ParseError,
  isRadixLiteralText,
  radixLiteralDecimalText,
  readRadixLiteral,
  deepMap,
  safeNumberType,
  type NumberTypeConfig,
  hasOwnProperty,
} from '@danielsimonjr/mathts-core/internal';
import { isCompatPolicyNode, isSafeProperty, setSafeProperty } from '../sandbox/customs.js';
import {
  MAX_EXPRESSION_LENGTH,
  MAX_PARSE_NESTING,
  MAX_PARSE_RECURSION,
} from '../sandbox/limits.js';
import {
  isOperatorTree,
  isParenthesisTree,
  isAccessorTree,
  isFunctionTree,
  bindParsedNodeScope,
  type MathNode,
} from '../node/Node.js';
import { expressionView } from '../evaluator/default-math-scope.js';
import { parseDefaults } from './parse-defaults.js';
import { currentConfig } from '../factory/current-config.js';
import { worksheetNodeFor } from '../node/WorksheetNode.js';
import { TOKENTYPE, isAt, type NodeConstructor, type ParserState } from './parser-state.js';
import {
  createWorksheetGrammar,
  isWorksheetKeyword,
  readWorksheetKeyword,
  readWorksheetSign,
  type WorksheetGrammar,
} from './worksheet-grammar.js';
import {
  OPERATOR_SYMBOLS,
  RADICAL_SYMBOLS,
  isLatinOrGreekCode,
  isLatinOrGreekLetter,
  isMathDigitCodePair,
  isMathDigitPair,
  isMathLetterCodePair,
  isMathLetterPair,
} from './char-classes.js';

/** A node carrying an optional parsed comment (attached during block parsing). */
type CommentableNode = MathNode & { comment?: string };

/** The typed-dispatch `parse` function plus the character-class helpers the
 *  tokenizer hangs off it. */
interface ParseFunction {
  // One expression gives one node; an array gives one node per element. A single
  // `string | string[]` signature made even `parse('x + 1')` a `MathNode | MathNode[]`
  // that every caller had to narrow before calling a node method.
  (expr: string, options?: ParseOptions): MathNode;
  (expr: string[], options?: ParseOptions): MathNode[];
  (expr: string | string[], options?: ParseOptions): MathNode | MathNode[];
  isAlpha(c: string, cPrev: string, cNext: string): boolean;
  isValidLatinOrGreek(c: string): boolean;
  isValidMathSymbol(high: string, low: string): boolean;
  isWhitespace(c: string, nestingLevel: number): boolean;
  isDecimalMark(c: string, cNext: string): boolean;
  isDigitDot(c: string): boolean;
  isDigit(c: string): boolean;
}

/** The injected typed-function builder used to assemble `parse`. */
interface TypedFunction {
  (name: string, signatures: Record<string, unknown>): ParseFunction;
}

/** Factory dependencies for createParse (typed builder, numeric parser,
 *  config, and the AST node constructors). */
interface ParseDependencies {
  typed: TypedFunction;
  numeric: (value: string, type: string) => unknown;
  /** A config object, or an accessor that returns the current config (compat `math.config`). */
  config: NumberTypeConfig | (() => NumberTypeConfig);
  AccessorNode: NodeConstructor;
  ArrayNode: NodeConstructor;
  AssignmentNode: NodeConstructor;
  BlockNode: NodeConstructor;
  ConditionalNode: NodeConstructor;
  ConstantNode: NodeConstructor;
  FunctionAssignmentNode: NodeConstructor;
  FunctionNode: NodeConstructor;
  IndexNode: NodeConstructor;
  ObjectNode: NodeConstructor;
  OperatorNode: NodeConstructor;
  ParenthesisNode: NodeConstructor;
  RangeNode: NodeConstructor;
  RelationalNode: NodeConstructor;
  SymbolNode: NodeConstructor;
}

const name = 'parse';
const dependencies = [
  'typed',
  'numeric',
  'config',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
] as const;

/** Options for `parse`: extra node constructors keyed by node type. */
export interface ParseOptions {
  nodes?: Record<string, NodeConstructor>;
  /**
   * Read the worksheet syntax: `:=` and `≡`, range variables `a..b`, programs with loops, the
   * operators `∈` and `∠`, prime notation and symbolic evaluation with `→`. Default false. The
   * mathjs grammar of the compat package has no such syntax and ignores the option.
   */
  worksheet?: boolean;
}

// Single-character ASCII delimiters that are never prefixes of a 2-character delimiter or number.
// Indexed by charCode (< 128) for O(1) zero-allocation tokenization.
const SINGLE_CHAR_DELIM: ReadonlyArray<string | undefined> = (() => {
  const table: Array<string | undefined> = new Array(128);
  for (const ch of [
    ',',
    '(',
    ')',
    '[',
    ']',
    '{',
    '}',
    '"',
    "'",
    ';',
    '+',
    '-',
    '*',
    '/',
    '%',
    '~',
    '&',
    '|',
  ]) {
    table[ch.charCodeAt(0)] = ch;
  }
  return table;
})();

const EMPTY_EXTRA_NODES: Record<string, NodeConstructor> = Object.freeze({});
const EMPTY_PARSE_OPTIONS: ParseOptions = Object.freeze({});

function isAsciiAlphaCode(code: number): boolean {
  return (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || code === 95 || code === 36;
}

function isAsciiDigitCode(code: number): boolean {
  return code >= 48 && code <= 57;
}

function isAsciiAlphaNumCode(code: number): boolean {
  return (
    (code >= 97 && code <= 122) ||
    (code >= 65 && code <= 90) ||
    (code >= 48 && code <= 57) ||
    code === 95 ||
    code === 36
  );
}

function relationalFn(tok: string): string | undefined {
  switch (tok) {
    case '==':
      return 'equal';
    case '!=':
      return 'unequal';
    case '<':
      return 'smaller';
    case '>':
      return 'larger';
    case '<=':
      return 'smallerEq';
    case '>=':
      return 'largerEq';
    default:
      return undefined;
  }
}

function shiftFn(tok: string): string | undefined {
  switch (tok) {
    case '<<':
      return 'leftShift';
    case '>>':
      return 'rightArithShift';
    case '>>>':
      return 'rightLogShift';
    default:
      return undefined;
  }
}

function multiplyDivideFn(tok: string): string | undefined {
  switch (tok) {
    case '*':
      return 'multiply';
    case '/':
      return 'divide';
    case '%':
    case 'mod':
      return 'mod';
    case '.*':
      return 'dotMultiply';
    case './':
      return 'dotDivide';
    default:
      return undefined;
  }
}

function unaryFn(tok: string): string | undefined {
  switch (tok) {
    case '-':
      return 'unaryMinus';
    case '+':
      return 'unaryPlus';
    case '~':
      return 'bitNot';
    case 'not':
      return 'not';
    default:
      return undefined;
  }
}

function isNamedDelimiter(tok: string): boolean {
  const len = tok.length;
  if (len < 2 || len > 3) return false;
  switch (tok) {
    case 'mod':
    case 'to':
    case 'in':
    case 'and':
    case 'xor':
    case 'or':
    case 'not':
      return true;
    default:
      return false;
  }
}

/** The node classes of the parse dependencies. */
const NODE_CLASS_NAMES = [
  'Node',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
] as const;

/**
 * The node classes for a default-policy parse: `nodes` as given, unless one of them was
 * built under the mathjs policy; then every class is built by {@link parseDefaults} for
 * the scope, which is read with its node classes hidden (no getter of it runs here).
 */
function nativeNodeClasses<T extends Record<string, unknown>>(
  supplied: Record<string, unknown> | undefined,
  nodes: T
): T {
  if (supplied === undefined || !Object.values(nodes).some(isCompatPolicyNode)) return nodes;
  const hidden: ReadonlySet<PropertyKey> = new Set(NODE_CLASS_NAMES);
  const scope = new Proxy(supplied, {
    get: (target, key, receiver) =>
      hidden.has(key) ? undefined : Reflect.get(target, key, receiver),
    has: (target, key) => !hidden.has(key) && Reflect.has(target, key),
  });
  const built = parseDefaults(scope, Object.keys(nodes));
  return { ...nodes, ...built } as T;
}

export const createParse = /* #__PURE__ */ factory(
  name,
  [...dependencies],
  (
    {
      typed,
      numeric,
      config,
      AccessorNode,
      ArrayNode,
      AssignmentNode,
      BlockNode,
      ConditionalNode,
      ConstantNode,
      FunctionAssignmentNode,
      FunctionNode,
      IndexNode,
      ObjectNode,
      OperatorNode,
      ParenthesisNode,
      RangeNode,
      RelationalNode,
      SymbolNode,
    }: ParseDependencies,
    supplied
  ) => {
    const compatSyntax = supplied?.compatSyntax === true;
    if (!compatSyntax) {
      // The default parse builds its trees of default-policy nodes only. A scope that
      // carries node classes of the mathjs policy (the instance of the compat package)
      // gets nodes built for it here, as for a scope without node classes: the names
      // that `evaluate` denies stay hidden and member access keeps the hardened rules.
      const nodes = nativeNodeClasses(supplied, {
        AccessorNode,
        ArrayNode,
        AssignmentNode,
        BlockNode,
        ConditionalNode,
        ConstantNode,
        FunctionAssignmentNode,
        FunctionNode,
        IndexNode,
        ObjectNode,
        OperatorNode,
        ParenthesisNode,
        RangeNode,
        RelationalNode,
        SymbolNode,
      });
      ({
        AccessorNode,
        ArrayNode,
        AssignmentNode,
        BlockNode,
        ConditionalNode,
        ConstantNode,
        FunctionAssignmentNode,
        FunctionNode,
        IndexNode,
        ObjectNode,
        OperatorNode,
        ParenthesisNode,
        RangeNode,
        RelationalNode,
        SymbolNode,
      } = nodes);
    }
    const explicitScope = supplied?.mathWithTransform;
    const runtimeMath =
      explicitScope && typeof explicitScope === 'object'
        ? expressionView(explicitScope as Record<string, unknown>)
        : supplied && typeof supplied.config === 'function' && typeof supplied.matrix === 'function'
          ? expressionView(supplied)
          : undefined;
    /**
     * Parse an expression. Returns a node tree, which can be evaluated by
     * invoking node.evaluate() or transformed into a functional object via node.compile().
     *
     * Note the evaluating arbitrary expressions may involve security risks,
     * see [https://mathjs.org/docs/expressions/security.html](https://mathjs.org/docs/expressions/security.html) for more information.
     *
     * Syntax:
     *
     *     math.parse(expr)
     *     math.parse(expr, options)
     *     math.parse([expr1, expr2, expr3, ...])
     *     math.parse([expr1, expr2, expr3, ...], options)
     *
     * Example:
     *
     *     const node1 = math.parse('sqrt(3^2 + 4^2)')
     *     node1.compile().evaluate() // 5
     *
     *     let scope = {a:3, b:4}
     *     const node2 = math.parse('a * b')
     *     node2.evaluate(scope) // 12
     *     const code2 = node2.compile()
     *     code2.evaluate(scope) // 12
     *     scope.a = 5
     *     code2.evaluate(scope) // 20
     *
     *     const nodes = math.parse(['a = 3', 'b = 4', 'a * b'])
     *     nodes[2].compile().evaluate() // 12
     *
     * See also:
     *
     *     evaluate, compile
     *
     * @param expr - Expression to be parsed
     * @param options - Optional. Available options:
     *                                                   - `nodes` a set of custom nodes
     *                                                   - `worksheet` read the worksheet syntax
     * @returns node
     * @throws {Error}
     */
    const parse = typed(name, {
      string: function (expression: string): MathNode {
        if (expression.length > MAX_EXPRESSION_LENGTH) {
          throw new ParseError(`expression exceeds ${MAX_EXPRESSION_LENGTH} characters`);
        }
        return parseStart(expression, EMPTY_PARSE_OPTIONS);
      },
      'Array | Matrix': function (expressions: unknown) {
        return parseMultiple(expressions, EMPTY_PARSE_OPTIONS);
      },
      'string, Object': function (expression: string, options: ParseOptions): MathNode {
        if (expression.length > MAX_EXPRESSION_LENGTH) {
          throw new ParseError(`expression exceeds ${MAX_EXPRESSION_LENGTH} characters`);
        }
        return parseStart(expression, options);
      },
      'Array | Matrix, Object': parseMultiple,
    });

    function parseMultiple(expressions: unknown, options: ParseOptions = EMPTY_PARSE_OPTIONS) {
      // parse an array or matrix with expressions
      return deepMap(expressions, function (elem: unknown): MathNode {
        if (typeof elem !== 'string') throw new TypeError('String expected');

        return parseStart(elem, options);
      });
    }

    // map with all delimiters
    const DELIMITERS: Record<string, boolean> = {
      ',': true,
      '(': true,
      ')': true,
      '[': true,
      ']': true,
      '{': true,
      '}': true,
      '"': true,
      "'": true,
      ';': true,

      '+': true,
      '-': true,
      '*': true,
      '.*': true,
      '/': true,
      './': true,
      '%': true,
      '^': true,
      '.^': true,
      '~': true,
      '!': true,
      '&': true,
      '|': true,
      '^|': true,
      '=': true,
      ':': true,
      '?': true,
      '?.': true,
      '??': true,

      '==': true,
      '!=': true,
      '<': true,
      '>': true,
      '<=': true,
      '>=': true,

      '<<': true,
      '>>': true,
      '>>>': true,
      '.': true,
    };

    // map with all named delimiters
    const NAMED_DELIMITERS: Record<string, boolean> = {
      mod: true,
      to: true,
      in: true,
      and: true,
      xor: true,
      or: true,
      not: true,
    };

    const ESCAPE_CHARACTERS: Record<string, string> = {
      '"': '"',
      "'": "'",
      '\\': '\\',
      '/': '/',
      b: '\b',
      f: '\f',
      n: '\n',
      r: '\r',
      t: '\t',
      // note that \u is handled separately in parseStringToken()
    };

    function initialState(): ParserState {
      return {
        extraNodes: {}, // current extra nodes, must be careful not to mutate
        expression: '', // current expression
        comment: '', // last parsed comment
        index: 0, // current index in expr
        token: '', // current token
        tokenType: TOKENTYPE.NULL, // type of the token
        nestingLevel: 0, // level of nesting inside parameters, used to ignore newline characters
        conditionalLevel: null, // when a conditional is being parsed, the level of the conditional is stored here
        recursionDepth: 0, // re-entries of parseAssignment and parseUnary, capped by MAX_PARSE_RECURSION
        worksheet: false, // the worksheet syntax is on
        outerNesting: 0, // bracket levels outside the current program block
        loopDepth: 0, // loops around the current statement
        programDepth: 0, // programs around the current statement
        operand: null, // an operand that a statement rule has read already
      };
    }

    /**
     * View upto `length` characters of the expression starting at the current character.
     *
     * @param state
     * @param length - Number of characters to view. Default is `1`.
     * @private
     */
    function currentString(state: ParserState, length: number): string {
      return state.expression.substr(state.index, length);
    }

    /**
     * View the current character. Returns '' if end of expression is reached.
     *
     * @param state
     * @private
     */
    function currentCharacter(state: ParserState): string {
      return currentString(state, 1);
    }

    /**
     * Get the next character from the expression.
     * The character is stored into the char c. If the end of the expression is
     * reached, the function puts an empty string in c.
     * @private
     */
    function next(state: ParserState): void {
      state.index++;
    }

    /**
     * Preview the previous character from the expression.
     * @returns cNext
     * @private
     */
    function prevCharacter(state: ParserState): string {
      return state.expression.charAt(state.index - 1);
    }

    /**
     * Preview the next character from the expression.
     * @returns cNext
     * @private
     */
    function nextCharacter(state: ParserState): string {
      return state.expression.charAt(state.index + 1);
    }

    /** True at the `..` of a worksheet range, whose first dot is no decimal mark: `1..5`. */
    function isRangeSign(state: ParserState): boolean {
      return state.worksheet && currentString(state, 2) === '..';
    }

    /** True for a word that may be a property name or an object key. */
    function isPropertyWord(state: ParserState): boolean {
      return (
        state.tokenType === TOKENTYPE.SYMBOL ||
        (state.tokenType === TOKENTYPE.DELIMITER &&
          (state.token in NAMED_DELIMITERS ||
            (state.worksheet && isWorksheetKeyword(state.token) && state.token !== 'on error')))
      );
    }

    // Per-parse cached flags & config (saved/restored on re-entry in parseStart).
    let useFastTokenizer = true;
    let activeHasExtraNodes = false;
    let activeConfig: NumberTypeConfig | undefined;

    function isDefaultAlphaAt(expr: string, len: number, idx: number): boolean {
      const code = expr.charCodeAt(idx);
      if (isLatinOrGreekCode(code)) return true;
      if (compatSyntax && (code === 0x00d7 || code === 0x00f7)) return true;
      if (code === 0xd835 && idx + 1 < len) {
        const nextCode = expr.charCodeAt(idx + 1);
        if (isMathLetterCodePair(code, nextCode)) return true;
        if (compatSyntax && isMathDigitCodePair(code, nextCode)) return true;
      }
      if (idx > 0 && expr.charCodeAt(idx - 1) === 0xd835) {
        if (isMathLetterCodePair(0xd835, code)) return true;
        if (compatSyntax && isMathDigitCodePair(0xd835, code)) return true;
      }
      return false;
    }

    function isDecimalDotAt(expr: string, len: number, idx: number, worksheet: boolean): boolean {
      if (idx >= len || expr.charCodeAt(idx) !== 46) return false;
      if (idx + 1 >= len) return true;
      const nextCode = expr.charCodeAt(idx + 1);
      if (nextCode === 47 || nextCode === 42 || nextCode === 94) return false;
      if (worksheet && nextCode === 46) return false;
      return true;
    }

    function scanFastNumber(state: ParserState, expr: string, len: number, start: number): void {
      state.tokenType = TOKENTYPE.NUMBER;
      let i = start;
      const c0 = expr.charCodeAt(i);

      // Binary, octal, or hex literal (`0b`, `0o`, `0x`)
      if (c0 === 48 && i + 1 < len) {
        const c1 = expr.charCodeAt(i + 1);
        if (c1 === 98 || c1 === 111 || c1 === 120) {
          i += 2;
          while (
            i < len &&
            (isAsciiAlphaNumCode(expr.charCodeAt(i)) || isDefaultAlphaAt(expr, len, i))
          ) {
            i++;
          }
          if (i < len && expr.charCodeAt(i) === 46) {
            i++;
            while (
              i < len &&
              (isAsciiAlphaNumCode(expr.charCodeAt(i)) || isDefaultAlphaAt(expr, len, i))
            ) {
              i++;
            }
          } else if (i < len && expr.charCodeAt(i) === 105) {
            i++;
            while (i < len && isAsciiDigitCode(expr.charCodeAt(i))) i++;
          }
          state.token = expr.slice(start, i);
          state.index = i;
          return;
        }
      }

      if (c0 === 46) {
        i++;
      } else {
        while (i < len && isAsciiDigitCode(expr.charCodeAt(i))) i++;
        if (isDecimalDotAt(expr, len, i, state.worksheet)) {
          i++;
        }
      }

      while (i < len && isAsciiDigitCode(expr.charCodeAt(i))) i++;

      // Exponential notation: "2.3e-4", "1.23e50", "2e+4"
      if (i < len) {
        const ec = expr.charCodeAt(i);
        if (ec === 69 || ec === 101) {
          const nextCode = i + 1 < len ? expr.charCodeAt(i + 1) : -1;
          if (isAsciiDigitCode(nextCode) || nextCode === 45 || nextCode === 43) {
            i++;
            if (nextCode === 45 || nextCode === 43) i++;
            if (i >= len || !isAsciiDigitCode(expr.charCodeAt(i))) {
              state.token = expr.slice(start, i);
              state.index = i;
              throw createSyntaxError(
                state,
                'Digit expected, got "' + (i < len ? expr.charAt(i) : '') + '"'
              );
            }
            while (i < len && isAsciiDigitCode(expr.charCodeAt(i))) i++;
            if (isDecimalDotAt(expr, len, i, state.worksheet)) {
              state.token = expr.slice(start, i);
              state.index = i;
              throw createSyntaxError(state, 'Digit expected, got "' + expr.charAt(i) + '"');
            }
          } else if (
            i + 1 < len &&
            expr.charCodeAt(i + 1) === 46 &&
            isDecimalDotAt(expr, len, i + 1, false)
          ) {
            state.token = expr.slice(start, i);
            state.index = i + 1;
            throw createSyntaxError(state, 'Digit expected, got "' + expr.charAt(i + 1) + '"');
          } else if (!compatSyntax) {
            state.token = expr.slice(start, i);
            state.index = i;
            throw createSyntaxError(
              state,
              'Digit expected, got "' +
                (i + 1 < len ? expr.charAt(i + 1) : 'end of expression') +
                '"'
            );
          }
        }
      }

      state.token = expr.slice(start, i);
      state.index = i;
    }

    function getTokenFast(state: ParserState): void {
      state.tokenType = TOKENTYPE.NULL;
      state.token = '';
      state.comment = '';

      const expr = state.expression;
      const len = expr.length;
      const nesting = state.nestingLevel;
      let i = state.index;

      // Skip comments and whitespace
      while (i < len) {
        const c0 = expr.charCodeAt(i);
        if (c0 === 32 || c0 === 9 || c0 === 0xa0) {
          i++;
          continue;
        }
        if ((c0 === 10 || c0 === 13) && nesting > 0) {
          i++;
          continue;
        }
        if (c0 === 35) {
          // '#' line comment
          const start = i;
          while (i < len && expr.charCodeAt(i) !== 10) i++;
          state.comment += expr.slice(start, i);
          if (i < len && nesting > 0 && expr.charCodeAt(i) === 10) {
            i++;
            continue;
          }
          break;
        }
        if (!compatSyntax && c0 === 47 && i + 1 < len) {
          const c1 = expr.charCodeAt(i + 1);
          if (c1 === 47) {
            // '//' line comment
            i += 2;
            while (i < len && expr.charCodeAt(i) !== 10) i++;
            if (i < len && nesting > 0 && expr.charCodeAt(i) === 10) {
              i++;
              continue;
            }
            break;
          }
          if (c1 === 42) {
            // '/*' block comment
            i += 2;
            while (i < len) {
              if (expr.charCodeAt(i) === 42 && i + 1 < len && expr.charCodeAt(i + 1) === 47) {
                i += 2;
                break;
              }
              i++;
            }
            if (i >= len && !(expr.charCodeAt(len - 2) === 42 && expr.charCodeAt(len - 1) === 47)) {
              state.index = i;
              throw createSyntaxError(state, 'Unclosed comment');
            }
            if (i < len) {
              const nc = expr.charCodeAt(i);
              if (
                nc === 32 ||
                nc === 9 ||
                nc === 0xa0 ||
                ((nc === 10 || nc === 13) && nesting > 0)
              ) {
                i++;
                continue;
              }
            }
            break;
          }
        }
        break;
      }

      state.index = i;

      if (i >= len) {
        state.tokenType = TOKENTYPE.DELIMITER;
        return;
      }

      const code = expr.charCodeAt(i);

      // Newline delimiter at top level
      if (code === 10 && nesting === 0) {
        state.tokenType = TOKENTYPE.DELIMITER;
        state.token = '\n';
        state.index = i + 1;
        return;
      }

      if (state.worksheet && readWorksheetSign(state)) return;

      // Fast ASCII path (handles 99%+ of tokens with zero regex/substr/hasOwnProperty overhead)
      if (code < 128) {
        // 1. ASCII identifier: a-z, A-Z, _, $
        if (isAsciiAlphaCode(code)) {
          let end = i + 1;
          while (end < len) {
            const c = expr.charCodeAt(end);
            if (isAsciiAlphaNumCode(c)) {
              end++;
            } else if (c >= 128 && isDefaultAlphaAt(expr, len, end)) {
              end++;
            } else {
              break;
            }
          }
          const tok = expr.slice(i, end);
          state.token = tok;
          state.index = end;
          if (isNamedDelimiter(tok)) {
            state.tokenType = TOKENTYPE.DELIMITER;
          } else {
            state.tokenType = TOKENTYPE.SYMBOL;
            if (state.worksheet) readWorksheetKeyword(state);
          }
          return;
        }

        // 2. ASCII digit: 0-9
        if (isAsciiDigitCode(code)) {
          scanFastNumber(state, expr, len, i);
          return;
        }

        // 3. Pure single-char ASCII delimiters: , ( ) [ ] { } " ' ; + - * / % ~ & |
        const single = SINGLE_CHAR_DELIM[code];
        if (single !== undefined) {
          state.tokenType = TOKENTYPE.DELIMITER;
          state.token = single;
          state.index = i + 1;
          return;
        }

        // 4. Colon ':' (never starts a 2-char delimiter once readWorksheetSign already checked ':=')
        if (code === 58) {
          state.tokenType = TOKENTYPE.DELIMITER;
          state.token = ':';
          state.index = i + 1;
          return;
        }

        // 5. Remaining multi-char-capable ASCII punctuation: ^ ? = ! < > .
        const nextCode = i + 1 < len ? expr.charCodeAt(i + 1) : -1;
        switch (code) {
          case 46: // '.'
            if (nextCode === 42) {
              state.tokenType = TOKENTYPE.DELIMITER;
              state.token = '.*';
              state.index = i + 2;
              return;
            }
            if (nextCode === 47) {
              state.tokenType = TOKENTYPE.DELIMITER;
              state.token = './';
              state.index = i + 2;
              return;
            }
            if (nextCode === 94) {
              state.tokenType = TOKENTYPE.DELIMITER;
              state.token = '.^';
              state.index = i + 2;
              return;
            }
            if (isAsciiDigitCode(nextCode)) {
              scanFastNumber(state, expr, len, i);
              return;
            }
            state.tokenType = TOKENTYPE.DELIMITER;
            state.token = '.';
            state.index = i + 1;
            return;
          case 94: // '^'
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 124) {
              state.token = '^|';
              state.index = i + 2;
            } else {
              state.token = '^';
              state.index = i + 1;
            }
            return;
          case 61: // '='
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 61) {
              state.token = '==';
              state.index = i + 2;
            } else {
              state.token = '=';
              state.index = i + 1;
            }
            return;
          case 33: // '!'
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 61) {
              state.token = '!=';
              state.index = i + 2;
            } else {
              state.token = '!';
              state.index = i + 1;
            }
            return;
          case 60: // '<'
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 61) {
              state.token = '<=';
              state.index = i + 2;
            } else if (nextCode === 60) {
              state.token = '<<';
              state.index = i + 2;
            } else {
              state.token = '<';
              state.index = i + 1;
            }
            return;
          case 62: // '>'
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 61) {
              state.token = '>=';
              state.index = i + 2;
            } else if (nextCode === 62) {
              if (i + 2 < len && expr.charCodeAt(i + 2) === 62) {
                state.token = '>>>';
                state.index = i + 3;
              } else {
                state.token = '>>';
                state.index = i + 2;
              }
            } else {
              state.token = '>';
              state.index = i + 1;
            }
            return;
          case 63: // '?'
            state.tokenType = TOKENTYPE.DELIMITER;
            if (nextCode === 63) {
              state.token = '??';
              state.index = i + 2;
            } else if (nextCode === 46) {
              // '?.' followed by a digit splits off '.' so `x?.5` parses as `x ? .5 : ...`
              if (i + 2 < len && isAsciiDigitCode(expr.charCodeAt(i + 2))) {
                state.token = '?';
                state.index = i + 1;
              } else {
                state.token = '?.';
                state.index = i + 2;
              }
            } else {
              state.token = '?';
              state.index = i + 1;
            }
            return;
          default:
            // Unknown ASCII character -> syntax error
            state.tokenType = TOKENTYPE.UNKNOWN;
            state.token = expr.slice(i);
            state.index = len;
            throw createSyntaxError(state, 'Syntax error in part "' + state.token + '"');
        }
      }

      // Non-ASCII character (>= 128)
      const c1 = expr.charAt(i);
      if (!compatSyntax) {
        if (hasOwnProperty(OPERATOR_SYMBOLS, c1)) {
          state.tokenType = TOKENTYPE.DELIMITER;
          state.token = OPERATOR_SYMBOLS[c1];
          state.index = i + 1;
          return;
        }
        if (hasOwnProperty(RADICAL_SYMBOLS, c1)) {
          state.tokenType = TOKENTYPE.DELIMITER;
          state.token = c1;
          state.index = i + 1;
          return;
        }
        if (i + 1 < len && isMathDigitCodePair(code, expr.charCodeAt(i + 1))) {
          throw createSyntaxError(
            state,
            `Unicode mathematical digit "${expr.slice(i, i + 2)}" is not allowed; use ASCII digits 0-9`
          );
        }
      }

      if (isDefaultAlphaAt(expr, len, i)) {
        let end = i + 1;
        while (end < len) {
          const c = expr.charCodeAt(end);
          if (isAsciiAlphaNumCode(c) || isDefaultAlphaAt(expr, len, end)) {
            end++;
          } else {
            break;
          }
        }
        const tok = expr.slice(i, end);
        state.token = tok;
        state.index = end;
        if (isNamedDelimiter(tok)) {
          state.tokenType = TOKENTYPE.DELIMITER;
        } else {
          state.tokenType = TOKENTYPE.SYMBOL;
          if (state.worksheet) readWorksheetKeyword(state);
        }
        return;
      }

      state.tokenType = TOKENTYPE.UNKNOWN;
      state.token = expr.slice(i);
      state.index = len;
      throw createSyntaxError(state, 'Syntax error in part "' + state.token + '"');
    }

    /**
     * Get next token in the current string expr.
     * The token and token type are available as token and tokenType
     * @private
     */
    function getToken(state: ParserState): void {
      if (useFastTokenizer) {
        getTokenFast(state);
        return;
      }
      getTokenSlow(state);
    }

    function getTokenSlow(state: ParserState): void {
      state.tokenType = TOKENTYPE.NULL;
      state.token = '';
      state.comment = '';

      // skip over ignored characters:
      while (true) {
        // comments: # line, // line, and /* */ block
        const c0 = currentCharacter(state);
        const c1 = currentString(state, 2);
        if (c0 === '#') {
          while (currentCharacter(state) !== '\n' && currentCharacter(state) !== '') {
            state.comment += currentCharacter(state);
            next(state);
          }
        } else if (compatSyntax) {
          // mathjs has the `#` comment only: `//` and `/*` are operators there.
        } else if (c1 === '//') {
          while (currentCharacter(state) !== '\n' && currentCharacter(state) !== '') {
            next(state);
          }
        } else if (c1 === '/*') {
          next(state);
          next(state);
          while (currentCharacter(state) !== '') {
            if (currentCharacter(state) === '*' && nextCharacter(state) === '/') {
              next(state);
              next(state);
              break;
            }
            next(state);
          }
          if (currentCharacter(state) === '') {
            throw createSyntaxError(state, 'Unclosed comment');
          }
        }
        // whitespace: space, tab, and newline when inside parameters
        if (parse.isWhitespace(currentCharacter(state), state.nestingLevel)) {
          next(state);
        } else {
          break;
        }
      }

      // check for end of expression
      if (currentCharacter(state) === '') {
        // token is still empty
        state.tokenType = TOKENTYPE.DELIMITER;
        return;
      }

      // check for new line character
      if (currentCharacter(state) === '\n' && !state.nestingLevel) {
        state.tokenType = TOKENTYPE.DELIMITER;
        state.token = currentCharacter(state);
        next(state);
        return;
      }

      if (state.worksheet && readWorksheetSign(state)) return;

      const c1 = currentCharacter(state);
      const c2 = currentString(state, 2);
      const c3 = currentString(state, 3);

      if (
        !compatSyntax &&
        (hasOwnProperty(RADICAL_SYMBOLS, c1) || hasOwnProperty(OPERATOR_SYMBOLS, c1))
      ) {
        state.tokenType = TOKENTYPE.DELIMITER;
        state.token = hasOwnProperty(OPERATOR_SYMBOLS, c1) ? OPERATOR_SYMBOLS[c1] : c1;
        next(state);
        return;
      }

      if (!compatSyntax && isMathDigitPair(c2.charAt(0), c2.charAt(1))) {
        throw createSyntaxError(
          state,
          `Unicode mathematical digit "${c2}" is not allowed; use ASCII digits 0-9`
        );
      }

      let delim = '';
      if (c3.length === 3 && DELIMITERS[c3]) {
        delim = c3;
      } else if (c2.length === 2 && DELIMITERS[c2]) {
        delim = c2;
      } else if (DELIMITERS[c1]) {
        delim = c1;
      }

      if (delim) {
        if (
          delim.endsWith('.') &&
          parse.isDigit(state.expression.charAt(state.index + delim.length))
        ) {
          delim = delim.slice(0, -1);
          if (delim.length > 0 && !DELIMITERS[delim]) {
            delim = '';
          }
        }
      }

      if (delim) {
        state.tokenType = TOKENTYPE.DELIMITER;
        state.token = delim;
        for (let i = 0; i < delim.length; i++) {
          next(state);
        }
        return;
      }

      // check for a number
      if (parse.isDigitDot(c1)) {
        state.tokenType = TOKENTYPE.NUMBER;

        // check for binary, octal, or hex
        const c2 = currentString(state, 2);
        if (c2 === '0b' || c2 === '0o' || c2 === '0x') {
          state.token += currentCharacter(state);
          next(state);
          state.token += currentCharacter(state);
          next(state);
          while (
            parse.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) ||
            parse.isDigit(currentCharacter(state))
          ) {
            state.token += currentCharacter(state);
            next(state);
          }
          if (currentCharacter(state) === '.') {
            // this number has a radix point
            state.token += '.';
            next(state);
            // get the digits after the radix
            while (
              parse.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) ||
              parse.isDigit(currentCharacter(state))
            ) {
              state.token += currentCharacter(state);
              next(state);
            }
          } else if (currentCharacter(state) === 'i') {
            // this number has a word size suffix
            state.token += 'i';
            next(state);
            // get the word size
            while (parse.isDigit(currentCharacter(state))) {
              state.token += currentCharacter(state);
              next(state);
            }
          }
          return;
        }

        // get number, can have a single dot
        if (currentCharacter(state) === '.') {
          state.token += currentCharacter(state);
          next(state);
        } else {
          while (parse.isDigit(currentCharacter(state))) {
            state.token += currentCharacter(state);
            next(state);
          }
          if (
            parse.isDecimalMark(currentCharacter(state), nextCharacter(state)) &&
            !isRangeSign(state)
          ) {
            state.token += currentCharacter(state);
            next(state);
          }
        }

        while (parse.isDigit(currentCharacter(state))) {
          state.token += currentCharacter(state);
          next(state);
        }
        // check for exponential notation like "2.3e-4", "1.23e50" or "2e+4"
        if (currentCharacter(state) === 'E' || currentCharacter(state) === 'e') {
          if (
            parse.isDigit(nextCharacter(state)) ||
            nextCharacter(state) === '-' ||
            nextCharacter(state) === '+'
          ) {
            state.token += currentCharacter(state);
            next(state);

            if (currentCharacter(state) === '+' || currentCharacter(state) === '-') {
              state.token += currentCharacter(state);
              next(state);
            }
            // Scientific notation MUST be followed by an exponent
            if (!parse.isDigit(currentCharacter(state))) {
              throw createSyntaxError(
                state,
                'Digit expected, got "' + currentCharacter(state) + '"'
              );
            }

            while (parse.isDigit(currentCharacter(state))) {
              state.token += currentCharacter(state);
              next(state);
            }

            if (
              parse.isDecimalMark(currentCharacter(state), nextCharacter(state)) &&
              !isRangeSign(state)
            ) {
              throw createSyntaxError(
                state,
                'Digit expected, got "' + currentCharacter(state) + '"'
              );
            }
          } else if (
            parse.isDecimalMark(nextCharacter(state), state.expression.charAt(state.index + 2))
          ) {
            next(state);
            throw createSyntaxError(state, 'Digit expected, got "' + currentCharacter(state) + '"');
          } else if (!compatSyntax) {
            // mathjs ends the number here and reads the `e` as a symbol (`2e` is `2 * e`).
            throw createSyntaxError(
              state,
              'Digit expected, got "' + (nextCharacter(state) || 'end of expression') + '"'
            );
          }
        }

        return;
      }

      // check for variables, functions, named operators
      if (parse.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state))) {
        while (
          parse.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) ||
          parse.isDigit(currentCharacter(state))
        ) {
          state.token += currentCharacter(state);
          next(state);
        }

        if (hasOwnProperty(NAMED_DELIMITERS, state.token)) {
          state.tokenType = TOKENTYPE.DELIMITER;
        } else {
          state.tokenType = TOKENTYPE.SYMBOL;
          if (state.worksheet) readWorksheetKeyword(state);
        }

        return;
      }

      // something unknown is found, wrong characters -> a syntax error
      state.tokenType = TOKENTYPE.UNKNOWN;
      while (currentCharacter(state) !== '') {
        state.token += currentCharacter(state);
        next(state);
      }
      throw createSyntaxError(state, 'Syntax error in part "' + state.token + '"');
    }

    /**
     * Get next token and skip newline tokens
     */
    function getTokenSkipNewline(state: ParserState): void {
      do {
        getToken(state);
      } while (state.token === '\n');
    }

    /**
     * Open parameters.
     * New line characters will be ignored until closeParams(state) is called
     */
    function openParams(state: ParserState): void {
      if (state.outerNesting + state.nestingLevel >= MAX_PARSE_NESTING) {
        throw createSyntaxError(state, 'expression exceeds nesting limit');
      }
      state.nestingLevel++;
    }

    /**
     * Count one re-entry of a self-recursive grammar rule and refuse past the cap, so a chain with
     * no parenthesis to count (`-` x 20000, `a=a=...`) ends in a SyntaxError and not a RangeError.
     */
    function enterRecursion(state: ParserState): void {
      if (++state.recursionDepth > MAX_PARSE_RECURSION) {
        throw createSyntaxError(state, 'expression exceeds nesting limit');
      }
    }

    /**
     * Close parameters.
     * New line characters will no longer be ignored
     */
    function closeParams(state: ParserState): void {
      state.nestingLevel--;
    }

    /**
     * Checks whether the current character `c` is a valid alpha character:
     *
     * - A latin letter (upper or lower case) Ascii: a-z, A-Z
     * - An underscore                        Ascii: _
     * - A dollar sign                        Ascii: $
     * - A latin letter with accents          Unicode: \u00C0 - \u02AF
     * - A greek letter                       Unicode: \u0370 - \u03FF
     * - A mathematical alphanumeric symbol   Unicode: \u{1D400} - \u{1D7FF} excluding invalid code points
     *
     * The previous and next characters are needed to determine whether
     * this character is part of a unicode surrogate pair.
     *
     * @param c - Current character in the expression
     * @param cPrev - Previous character
     * @param cNext - Next character
     */
    const defaultIsAlpha = function isAlpha(c: string, cPrev: string, cNext: string): boolean {
      return (
        parse.isValidLatinOrGreek(c) ||
        parse.isValidMathSymbol(c, cNext) ||
        parse.isValidMathSymbol(cPrev, c)
      );
    };
    parse.isAlpha = defaultIsAlpha;

    /**
     * Test whether a character is a valid latin, greek, or letter-like character
     * (the letter table in parsing/char-classes.ts).
     * @param c
     */
    const defaultIsValidLatinOrGreek = function isValidLatinOrGreek(c: string): boolean {
      return isLatinOrGreekLetter(c) || (compatSyntax && (c === '×' || c === '÷'));
    };
    parse.isValidLatinOrGreek = defaultIsValidLatinOrGreek;

    /**
     * Test whether two given 16 bit characters form a surrogate pair of a
     * unicode math symbol.
     *
     * https://unicode-table.com/en/
     * https://www.wikiwand.com/en/Mathematical_operators_and_symbols_in_Unicode
     *
     * Note: In ES6 will be unicode aware:
     * https://stackoverflow.com/questions/280712/javascript-unicode-regexes
     * https://mathiasbynens.be/notes/es6-unicode-regex
     *
     * @param high
     * @param low
     */
    const defaultIsValidMathSymbol = function isValidMathSymbol(
      high: string,
      low: string
    ): boolean {
      return isMathLetterPair(high, low) || (compatSyntax && isMathDigitPair(high, low));
    };
    parse.isValidMathSymbol = defaultIsValidMathSymbol;

    /**
     * Check whether given character c is a white space character: space, tab, or enter
     * @param c
     * @param nestingLevel
     */
    const defaultIsWhitespace = function isWhitespace(c: string, nestingLevel: number): boolean {
      return (
        c === ' ' ||
        c === '\t' ||
        c === '\u00A0' ||
        ((c === '\n' || c === '\r') && nestingLevel > 0)
      );
    };
    parse.isWhitespace = defaultIsWhitespace;

    /**
     * Test whether the character c is a decimal mark (dot).
     * This is the case when it's not the start of a delimiter '.*', './', or '.^'
     * @param c
     * @param cNext
     */
    const defaultIsDecimalMark = function isDecimalMark(c: string, cNext: string): boolean {
      return c === '.' && cNext !== '/' && cNext !== '*' && cNext !== '^';
    };
    parse.isDecimalMark = defaultIsDecimalMark;

    /**
     * checks if the given char c is a digit or dot
     * @param c - a string with one character
     */
    const defaultIsDigitDot = function isDigitDot(c: string): boolean {
      return (c >= '0' && c <= '9') || c === '.';
    };
    parse.isDigitDot = defaultIsDigitDot;

    /**
     * checks if the given char c is a digit
     * @param c - a string with one character
     */
    const defaultIsDigit = function isDigit(c: string): boolean {
      return c >= '0' && c <= '9';
    };
    parse.isDigit = defaultIsDigit;

    /**
     * Start of the parse levels below, in order of precedence
     * @returns node
     * @private
     */
    function parseStart(expression: string, options: ParseOptions): MathNode {
      const prevFast = useFastTokenizer;
      const prevHasExtra = activeHasExtraNodes;
      const prevConfig = activeConfig;
      useFastTokenizer =
        parse.isAlpha === defaultIsAlpha &&
        parse.isValidLatinOrGreek === defaultIsValidLatinOrGreek &&
        parse.isValidMathSymbol === defaultIsValidMathSymbol &&
        parse.isWhitespace === defaultIsWhitespace &&
        parse.isDecimalMark === defaultIsDecimalMark &&
        parse.isDigitDot === defaultIsDigitDot &&
        parse.isDigit === defaultIsDigit;
      const extraNodes = options.nodes;
      activeHasExtraNodes = extraNodes !== undefined;
      activeConfig = currentConfig(config);

      try {
        const state = initialState();
        state.expression = expression;
        state.extraNodes = extraNodes ?? EMPTY_EXTRA_NODES;
        state.worksheet = !compatSyntax && options.worksheet === true;
        getToken(state);

        const node = parseBlock(state);

        // check for garbage at the end of the expression
        // an expression ends with a empty character '' and tokenType DELIMITER
        if (state.token !== '') {
          if (state.tokenType === TOKENTYPE.DELIMITER) {
            // user entered a not existing operator like "//"

            // TODO: give hints for aliases, for example with "<>" give as hint " did you mean !== ?"
            throw createError(state, 'Unexpected operator ' + state.token);
          } else {
            throw createSyntaxError(state, 'Unexpected part "' + state.token + '"');
          }
        }

        if (runtimeMath) bindParsedNodeScope(node, runtimeMath);
        return node;
      } finally {
        useFastTokenizer = prevFast;
        activeHasExtraNodes = prevHasExtra;
        activeConfig = prevConfig;
      }
    }

    /**
     * Parse a block with expressions. Expressions can be separated by a newline
     * character '\n', or by a semicolon ';'. In case of a semicolon, no output
     * of the preceding line is returned.
     * @returns node
     * @private
     */
    function parseBlock(state: ParserState): MathNode {
      let node: MathNode | undefined;
      let blocks: Array<{ node: MathNode; visible: boolean }> | undefined;
      let nodePushed = true;

      while (state.token !== '') {
        if (state.token !== '\n' && state.token !== ';') {
          node = parseAssignment(state);
          nodePushed = false;
          if (state.comment) {
            (node as CommentableNode).comment = state.comment;
          }
        }

        if (state.token === '\n' || state.token === ';') {
          if (blocks === undefined) blocks = [];
          if (node && !nodePushed) {
            blocks.push({ node, visible: state.token !== ';' });
            nodePushed = true;
          }
          getToken(state);
        } else {
          if (node && blocks !== undefined && !nodePushed) {
            blocks.push({ node, visible: state.token !== ';' });
          }
          break;
        }
      }

      if (blocks !== undefined && blocks.length > 0) {
        return new BlockNode(blocks);
      } else {
        if (!node) {
          // ConstantNode is loosely typed (any), so annotate to keep `node`
          // narrowed to MathNode after this assignment.
          node = new ConstantNode(undefined) as MathNode;
          if (state.comment) {
            (node as CommentableNode).comment = state.comment;
          }
        }

        return node;
      }
    }

    /**
     * Assignment of a function or variable,
     * - can be a variable like 'a=2.3'
     * - or a updating an existing variable like 'matrix(2,3:5)=[6,7,8]'
     * - defining a function like 'f(x) = x^2'
     * @returns node
     * @private
     */
    function parseAssignment(state: ParserState): MathNode {
      enterRecursion(state);
      try {
        return state.worksheet ? worksheetRules().statement(state) : parseAssignmentRule(state);
      } finally {
        state.recursionDepth--;
      }
    }

    function parseAssignmentRule(state: ParserState): MathNode {
      let name: string;
      let args: string[];
      let value: MathNode;
      let valid: boolean;

      const node = parseConditional(state);

      if (state.token === '=') {
        if (isSymbolNode(node)) {
          // parse a variable assignment like 'a = 2/3'
          name = node.name;
          getTokenSkipNewline(state);
          value = parseAssignment(state);
          return new AssignmentNode(new SymbolNode(name), value);
        } else if (isAccessorTree(node)) {
          // parse a matrix subset assignment like 'A[1,2] = 4'
          const accessor = node;
          if (accessor.optionalChaining) {
            throw createSyntaxError(state, 'Cannot assign to optional chain');
          }
          getTokenSkipNewline(state);
          value = parseAssignment(state);
          return new AssignmentNode(accessor.object, accessor.index, value);
        } else if (isFunctionTree(node) && isSymbolNode(node.fn)) {
          // parse function assignment like 'f(x) = x^2'
          valid = true;
          args = [];

          const fnNode = node;
          name = fnNode.name;
          fnNode.args.forEach(function (arg: MathNode, index: number) {
            if (isSymbolNode(arg)) {
              args[index] = arg.name;
            } else {
              valid = false;
            }
          });

          if (valid) {
            getTokenSkipNewline(state);
            value = parseAssignment(state);
            return new FunctionAssignmentNode(name, args, value);
          }
        }

        throw createSyntaxError(state, 'Invalid left hand side of assignment operator =');
      }

      return node;
    }

    /**
     * conditional operation
     *
     *     condition ? truePart : falsePart
     *
     * Note: conditional operator is right-associative
     *
     * @returns node
     * @private
     */
    function parseConditional(state: ParserState): MathNode {
      let node = parseLogicalOr(state);

      while (state.token === '?') {
        // set a conditional level, the range operator will be ignored as long
        // as conditionalLevel === state.nestingLevel.
        const prev = state.conditionalLevel;
        state.conditionalLevel = state.nestingLevel;
        getTokenSkipNewline(state);

        const condition = node;
        const trueExpr = parseAssignment(state);

        if ((state.token as string) !== ':')
          throw createSyntaxError(state, 'False part of conditional expression expected');

        state.conditionalLevel = null;
        getTokenSkipNewline(state);

        const falseExpr = parseAssignment(state); // Note: check for conditional operator again, right associativity

        node = new ConditionalNode(condition, trueExpr, falseExpr);

        // restore the previous conditional level
        state.conditionalLevel = prev;
      }

      return node;
    }

    /**
     * logical or, 'x or y'
     * @returns node
     * @private
     */
    function parseLogicalOr(state: ParserState): MathNode {
      let node = parseLogicalXor(state);

      while (state.token === 'or') {
        getTokenSkipNewline(state);
        node = new OperatorNode('or', 'or', [node, parseLogicalXor(state)]);
      }

      return node;
    }

    /**
     * logical exclusive or, 'x xor y'
     * @returns node
     * @private
     */
    function parseLogicalXor(state: ParserState): MathNode {
      let node = parseLogicalAnd(state);

      while (state.token === 'xor') {
        getTokenSkipNewline(state);
        node = new OperatorNode('xor', 'xor', [node, parseLogicalAnd(state)]);
      }

      return node;
    }

    /**
     * logical and, 'x and y'
     * @returns node
     * @private
     */
    function parseLogicalAnd(state: ParserState): MathNode {
      let node = parseBitwiseOr(state);

      while (state.token === 'and') {
        getTokenSkipNewline(state);
        node = new OperatorNode('and', 'and', [node, parseBitwiseOr(state)]);
      }

      return node;
    }

    /**
     * bitwise or, 'x | y'
     * @returns node
     * @private
     */
    function parseBitwiseOr(state: ParserState): MathNode {
      let node = parseBitwiseXor(state);

      while (state.token === '|') {
        getTokenSkipNewline(state);
        node = new OperatorNode('|', 'bitOr', [node, parseBitwiseXor(state)]);
      }

      return node;
    }

    /**
     * bitwise exclusive or (xor), 'x ^| y'
     * @returns node
     * @private
     */
    function parseBitwiseXor(state: ParserState): MathNode {
      let node = parseBitwiseAnd(state);

      while (state.token === '^|') {
        getTokenSkipNewline(state);
        node = new OperatorNode('^|', 'bitXor', [node, parseBitwiseAnd(state)]);
      }

      return node;
    }

    /**
     * bitwise and, 'x & y'
     * @returns node
     * @private
     */
    function parseBitwiseAnd(state: ParserState): MathNode {
      let node = parseRelational(state);

      while (state.token === '&') {
        getTokenSkipNewline(state);
        node = new OperatorNode('&', 'bitAnd', [node, parseRelational(state)]);
      }

      return node;
    }

    /**
     * Parse a chained conditional, like 'a > b >= c'
     * @returns node
     */
    function parseRelational(state: ParserState): MathNode {
      const first = parseMembership(state);
      let fn = relationalFn(state.token);
      if (fn === undefined) return first;

      const firstOp = state.token;
      const firstFn = fn;
      getTokenSkipNewline(state);
      const second = parseMembership(state);

      fn = relationalFn(state.token);
      if (fn === undefined) {
        return new OperatorNode(firstOp, firstFn, [first, second]);
      }

      const params: MathNode[] = [first, second];
      const conditionals: string[] = [firstFn];
      while (fn !== undefined) {
        conditionals.push(fn);
        getTokenSkipNewline(state);
        params.push(parseMembership(state));
        fn = relationalFn(state.token);
      }
      return new RelationalNode(conditionals, params);
    }

    /** The worksheet operator `x ∈ S`. Its token is a syntax error in the other grammars. */
    function parseMembership(state: ParserState): MathNode {
      const node = parseShift(state);
      if (!state.worksheet || state.token !== '∈') return node;
      getTokenSkipNewline(state);
      return worksheetRules().call('elementOf', [node, parseShift(state)]);
    }

    /**
     * Bitwise left shift, bitwise right arithmetic shift, bitwise right logical shift
     * @returns node
     * @private
     */
    function parseShift(state: ParserState): MathNode {
      let node = parseConversion(state);
      let fn = shiftFn(state.token);

      while (fn !== undefined) {
        const name = state.token;
        getTokenSkipNewline(state);
        node = new OperatorNode(name, fn, [node, parseConversion(state)]);
        fn = shiftFn(state.token);
      }

      return node;
    }

    /**
     * conversion operators 'to' and 'in'
     * @returns node
     * @private
     */
    function parseConversion(state: ParserState): MathNode {
      let node = parseRange(state);

      while (state.token === 'to' || state.token === 'in') {
        const name = state.token;
        getTokenSkipNewline(state);

        if (name === 'in' && '])},;'.includes(state.token)) {
          // end of expression -> this is the unit 'in' ('inch')
          node = new OperatorNode('*', 'multiply', [node, new SymbolNode('in')], true);
        } else {
          // operator 'a to b' or 'a in b'
          node = new OperatorNode(name, 'to', [node, parseRange(state)]);
        }
      }

      return node;
    }

    /**
     * parse range, "start:end", "start:step:end", ":", "start:", ":end", etc
     * @returns node
     * @private
     */
    function parseRange(state: ParserState): MathNode {
      let node: MathNode;

      if (state.token === ':') {
        if (state.conditionalLevel === state.nestingLevel) {
          // we are in the midst of parsing a conditional operator, so not
          // a range, but rather an empty true-expr, which is considered a
          // syntax error
          throw createSyntaxError(
            state,
            'The true-expression of a conditional operator may not be empty'
          );
        } else {
          // implicit start of range = 1 (one-based), or the index origin of a worksheet
          node = state.worksheet ? new SymbolNode('ORIGIN') : new ConstantNode(1);
        }
      } else {
        // explicit start
        node = parseAddSubtract(state);
        if (state.token === '..') return worksheetRules().range(state, node);
      }

      if (state.token === ':' && state.conditionalLevel !== state.nestingLevel) {
        // we ignore the range operator when a conditional operator is being processed on the same level
        const params: MathNode[] = [node];

        // parse step and end
        while (state.token === ':' && params.length < 3) {
          getTokenSkipNewline(state);

          if (
            (state.token as string) === ')' ||
            (state.token as string) === ']' ||
            (state.token as string) === ',' ||
            (state.token as string) === ''
          ) {
            // implicit end
            params.push(new SymbolNode('end'));
          } else {
            // explicit end
            params.push(parseAddSubtract(state));
          }
        }

        if (params.length === 3) {
          // params = [start, step, end]
          node = new RangeNode(params[0], params[2], params[1]); // start, end, step
        } else {
          // length === 2
          // params = [start, end]
          node = new RangeNode(params[0], params[1]); // start, end
        }
      }

      return node;
    }

    /**
     * add or subtract
     * @returns node
     * @private
     */
    function parseAddSubtract(state: ParserState): MathNode {
      let node = parseMultiplyDivideModulus(state);

      while (state.token === '+' || state.token === '-') {
        const name = state.token;
        const fn = name === '+' ? 'add' : 'subtract';

        getTokenSkipNewline(state);
        const rightNode = parseMultiplyDivideModulus(state);
        if ((rightNode as MathNode & { isPercentage?: boolean }).isPercentage) {
          node = new OperatorNode(name, fn, [
            node,
            new OperatorNode('*', 'multiply', [node, rightNode]),
          ]);
        } else {
          node = new OperatorNode(name, fn, [node, rightNode]);
        }
      }

      return node;
    }

    /**
     * multiply, divide, modulus
     * @returns node
     * @private
     */
    function parseMultiplyDivideModulus(state: ParserState): MathNode {
      let node = parsePolar(state);
      let fn = multiplyDivideFn(state.token);

      while (fn !== undefined) {
        const name = state.token;
        getTokenSkipNewline(state);
        node = new OperatorNode(name, fn, [node, parsePolar(state)]);
        fn = multiplyDivideFn(state.token);
      }

      return node;
    }

    /** The worksheet operator `r∠φ`, above `*` and `/` and below an implicit product (`30 deg`). */
    function parsePolar(state: ParserState): MathNode {
      const node = parseImplicitMultiplication(state);
      if (!state.worksheet || state.token !== '∠') return node;
      getTokenSkipNewline(state);
      return worksheetRules().call('complexFromPolar', [node, parseImplicitMultiplication(state)]);
    }

    /**
     * implicit multiplication
     * @returns node
     * @private
     */
    function parseImplicitMultiplication(state: ParserState): MathNode {
      let node = parseRule2(state);
      let last = node;

      while (true) {
        const tok = state.token;
        if (
          state.tokenType === TOKENTYPE.SYMBOL ||
          tok === '(' ||
          (tok === 'in' &&
            (isConstantNode(node) ||
              (isOperatorTree(node) &&
                node.fn === 'unaryMinus' &&
                isConstantNode(node.args[0])))) ||
          (state.tokenType === TOKENTYPE.NUMBER &&
            !isConstantNode(last) &&
            (!isOperatorTree(last) || last.op === '!')) ||
          (tok.length === 1 && tok.charCodeAt(0) > 127 && hasOwnProperty(RADICAL_SYMBOLS, tok))
        ) {
          // parse implicit multiplication
          //
          // symbol:      implicit multiplication like '2a', '(2+3)a', 'a b'
          // number:      implicit multiplication like '(2+3)2'
          // parenthesis: implicit multiplication like '2(3+4)', '(3+4)(1+2)'
          // radical:     implicit multiplication like '2√3', 'a√b', '√2√3'
          last = parseRule2(state);
          node = new OperatorNode('*', 'multiply', [node, last], true /* implicit */);
        } else {
          break;
        }
      }

      return node;
    }

    /**
     * Infamous "rule 2" as described in https://github.com/josdejong/mathjs/issues/792#issuecomment-361065370
     * And as amended in https://github.com/josdejong/mathjs/issues/2370#issuecomment-1054052164
     * Explicit division gets higher precedence than implicit multiplication
     * when the division matches this pattern:
     *   [unaryPrefixOp]?[number] / [number] [symbol]
     * @returns node
     * @private
     */
    function parseRule2(state: ParserState): MathNode {
      let node = parseUnaryPercentage(state);
      if (state.token !== '/') return node;
      let last = node;
      const tokenStates: ParserState[] = [];

      while (state.token === '/' && rule2Node(last)) {
        // Look ahead to see if the next token is a number
        tokenStates.push(Object.assign({}, state));
        getTokenSkipNewline(state);

        // Match the "number / number" part of the pattern
        if (state.tokenType === TOKENTYPE.NUMBER) {
          // Look ahead again
          tokenStates.push(Object.assign({}, state));
          getTokenSkipNewline(state);

          // Match the "symbol" part of the pattern, or a left parenthesis
          if (
            (state.tokenType as TOKENTYPE) === TOKENTYPE.SYMBOL ||
            (state.token as string) === '(' ||
            (state.token as string) === 'in'
          ) {
            // We've matched the pattern "number / number symbol".
            // Rewind once and build the "number / number" node; the symbol will be consumed later
            Object.assign(state, tokenStates.pop());
            tokenStates.pop();
            last = parseUnaryPercentage(state);
            node = new OperatorNode('/', 'divide', [node, last]);
          } else {
            // Not a match, so rewind
            tokenStates.pop();
            Object.assign(state, tokenStates.pop());
            break;
          }
        } else {
          // Not a match, so rewind
          Object.assign(state, tokenStates.pop());
          break;
        }
      }

      return node;
    }

    /**
     * Unary percentage operator (treated as `value / 100`)
     * @returns node
     * @private
     */
    function parseUnaryPercentage(state: ParserState): MathNode {
      let node = parseUnary(state);

      if (state.token === '%') {
        const previousState = Object.assign({}, state);
        getTokenSkipNewline(state);
        // We need to decide if this is a unary percentage % or binary modulo %
        // So we attempt to parse a unary expression at this point.
        // If it fails, then the only possibility is that this is a unary percentage.
        // If it succeeds, then we presume that this must be binary modulo, since the
        // only things that parseUnary can handle are _higher_ precedence than unary %.
        // In a worksheet `50% + 1` is a percentage: `%` is no modulo of a signed number there.
        try {
          if (state.worksheet && isAt(state, '+', '-')) {
            throw createSyntaxError(state, 'Value expected');
          }
          parseUnary(state);
          // Not sure if we could somehow use the result of that parseUnary? Without
          // further analysis/testing, safer just to discard and let the parse proceed
          Object.assign(state, previousState);
        } catch {
          // Not seeing a term at this point, so was a unary %
          node = new OperatorNode('/', 'divide', [node, new ConstantNode(100)], false, true);
        }
      }

      return node;
    }

    /**
     * Unary plus and minus, and logical and bitwise not
     * @returns node
     * @private
     */
    function parseUnary(state: ParserState): MathNode {
      enterRecursion(state);
      try {
        return parseUnaryRule(state);
      } finally {
        state.recursionDepth--;
      }
    }

    /**
     * Drop grouping parentheses that the tree does not need: the operand itself, and an atomic
     * base of ^ or !. A parenthesis around a compound base stays: it keeps toString() correct.
     */
    function stripGroupingParens(node: MathNode): MathNode {
      if (isParenthesisTree(node)) {
        return node.content;
      }
      if (isOperatorTree(node)) {
        const { op, fn, args } = node;
        if ((op === '^' || op === '!') && isParenthesisTree(args[0])) {
          const inner = args[0].content;
          if (isConstantNode(inner) || isSymbolNode(inner)) {
            return new OperatorNode(op, fn, [inner, ...args.slice(1)]);
          }
        }
      }
      return node;
    }

    function parseUnaryRule(state: ParserState): MathNode {
      const tok = state.token;
      if (tok.length === 1 && tok.charCodeAt(0) > 127 && hasOwnProperty(RADICAL_SYMBOLS, tok)) {
        // A radical is a call of its function: √x is sqrt(x), ∛x is cbrt(x), ∜x is nthRoot(x, 4).
        const radical = RADICAL_SYMBOLS[tok];
        getTokenSkipNewline(state);
        // The operand is the unary operand, as for unary minus: √2^2 is sqrt(2^2) and √x! is sqrt(x!).
        const operand = stripGroupingParens(parseUnary(state));
        const args: MathNode[] = [operand];
        if (radical.index !== undefined) {
          args.push(new ConstantNode(radical.index));
        }
        return new FunctionNode(radical.fn, args);
      }

      const fn = unaryFn(tok);
      if (fn !== undefined) {
        getTokenSkipNewline(state);
        return new OperatorNode(tok, fn, [parseUnary(state)]);
      }

      return parsePow(state);
    }

    /**
     * power
     * Note: power operator is right associative
     * @returns node
     * @private
     */
    function parsePow(state: ParserState): MathNode {
      let node: MathNode;
      let name: string;
      let fn: string;
      let params: MathNode[];

      node = parseNullishCoalescing(state);

      if (state.token === '^' || state.token === '.^') {
        name = state.token;
        fn = name === '^' ? 'pow' : 'dotPow';

        getTokenSkipNewline(state);
        params = [node, parseUnary(state)]; // Go back to unary, we can have '2^-3'
        node = new OperatorNode(name, fn, params);
      }

      return node;
    }

    /**
     * nullish coalescing operator
     * @returns node
     * @private
     */
    function parseNullishCoalescing(state: ParserState): MathNode {
      let node = parseLeftHandOperators(state);

      while (state.token === '??') {
        getTokenSkipNewline(state);
        node = new OperatorNode('??', 'nullish', [node, parseLeftHandOperators(state)]);
      }

      return node;
    }

    /**
     * Left hand operators: factorial x!, ctranspose x'
     * @returns node
     * @private
     */
    function parseLeftHandOperators(state: ParserState): MathNode {
      let node = (state.worksheet && worksheetRules().primary(state)) || parsePrimary(state);
      if (state.worksheet && state.token === "'" && isSymbolNode(node)) {
        node = worksheetRules().prime(state, node.name) ?? node;
      }

      while (state.token === '!' || state.token === "'") {
        const name = state.token;
        const fn = name === '!' ? 'factorial' : 'ctranspose';

        getToken(state);
        node = new OperatorNode(name, fn, [node]);
        node = parseAccessors(state, node);
      }

      return node;
    }

    /** Direct primary dispatcher avoiding 6-7 sequential fallback checks per number/paren/symbol. */
    function parsePrimary(state: ParserState): MathNode {
      const tt = state.tokenType;
      if (tt === TOKENTYPE.NUMBER) return parseNumber(state);
      if (tt === TOKENTYPE.SYMBOL) {
        return activeHasExtraNodes ? parseCustomNodes(state) : parseSymbol(state);
      }
      const tok = state.token;
      if (tok === '(') return parseParentheses(state);
      if (tok === '[') return parseMatrix(state);
      if (tok === '{') return parseObject(state);
      if (tok === '"' || tok === "'") return parseString(state);
      if (tt === TOKENTYPE.DELIMITER && isNamedDelimiter(tok)) return parseSymbol(state);
      return parseEnd(state);
    }

    /**
     * Parse a custom node handler. A node handler can be used to process
     * nodes in a custom way, for example for handling a plot.
     *
     * A handler must be passed as second argument of the parse function.
     * - must extend math.Node
     * - must contain a function _compile(defs: Object) : string
     * - must contain a function find(filter: Object) : Node[]
     * - must contain a function toString() : string
     * - the constructor is called with a single argument containing all parameters
     *
     * For example:
     *
     *     nodes = {
     *       'plot': PlotHandler
     *     }
     *
     * The constructor of the handler is called as:
     *
     *     node = new PlotHandler(params)
     *
     * The handler will be invoked when evaluating an expression like:
     *
     *     node = math.parse('plot(sin(x), x)', nodes)
     *
     * @returns node
     * @private
     */
    function parseCustomNodes(state: ParserState): MathNode {
      let params: MathNode[] = [];

      if (state.tokenType === TOKENTYPE.SYMBOL && hasOwnProperty(state.extraNodes, state.token)) {
        const CustomNode = state.extraNodes[state.token];

        getToken(state);

        // parse parameters
        if (state.token === '(') {
          params = [];

          openParams(state);
          getToken(state);

          if ((state.token as string) !== ')') {
            params.push(parseAssignment(state));

            // parse a list with parameters
            while ((state.token as string) === ',') {
              getToken(state);
              params.push(parseAssignment(state));
            }
          }

          if ((state.token as string) !== ')') {
            throw createSyntaxError(state, 'Parenthesis ) expected');
          }
          closeParams(state);
          getToken(state);
        }

        // create a new custom node
        // noinspection JSValidateTypes
        return new CustomNode(params);
      }

      return parseSymbol(state);
    }

    /**
     * parse symbols: functions, variables, constants, units
     * @returns node
     * @private
     */
    function parseSymbol(state: ParserState): MathNode {
      if (
        state.tokenType === TOKENTYPE.SYMBOL ||
        (state.tokenType === TOKENTYPE.DELIMITER && isNamedDelimiter(state.token))
      ) {
        const name = state.token;
        getToken(state);

        let node: MathNode;
        switch (name) {
          case 'true':
            node = new ConstantNode(true);
            break;
          case 'false':
            node = new ConstantNode(false);
            break;
          case 'null':
            node = new ConstantNode(null);
            break;
          case 'undefined':
            node = new ConstantNode(undefined);
            break;
          case 'NaN':
          case 'Infinity':
            node = new ConstantNode(numeric(name, 'number'));
            break;
          default:
            node = new SymbolNode(name);
            break;
        }

        // parse function parameters and matrix index
        return parseAccessors(state, node);
      }

      return parseString(state);
    }

    /**
     * parse accessors:
     * - function invocation in round brackets (...), for example sqrt(2) or sqrt?.(2) with optional chaining
     * - index enclosed in square brackets [...], for example A[2,3] or A?.[2,3] with optional chaining
     * - dot notation for properties, like foo.bar or foo?.bar with optional chaining
     * @param state
     * @param node - Node on which to apply the parameters. If there
     *                       are no parameters in the expression, the node
     *                       itself is returned
     * @param types - Optional. Filter the types of notations
     *                            can be ['(', '[', '.']
     * @returns node
     * @private
     */
    function parseAccessors(state: ParserState, node: MathNode, types?: string[]): MathNode {
      const firstTok = state.token;
      if (firstTok !== '(' && firstTok !== '[' && firstTok !== '.' && firstTok !== '?.') {
        return node;
      }
      let params: MathNode[];

      // Iterate and handle chained accessors, including repeated optional chaining
      while (true) {
        // Track whether an optional chaining operator precedes the next accessor
        let optional = false;

        // Consume an optional chaining operator if present
        if (state.token === '?.') {
          optional = true;
          // consume the '?.' token
          getToken(state);
        }

        const hasNextAccessor =
          (state.token === '(' || state.token === '[' || state.token === '.') &&
          (!types || types.includes(state.token));

        if (!(optional || hasNextAccessor)) {
          break;
        }

        params = [];

        if (state.token === '(') {
          if (optional || isSymbolNode(node) || isAccessorTree(node)) {
            // function invocation: fn(2, 3) or obj.fn(2, 3) or (anything)?.(2, 3)
            openParams(state);
            getToken(state);

            if ((state.token as string) !== ')') {
              params.push(parseAssignment(state));

              // parse a list with parameters
              while ((state.token as string) === ',') {
                getToken(state);
                params.push(parseAssignment(state));
              }
            }

            if ((state.token as string) !== ')') {
              throw createSyntaxError(state, 'Parenthesis ) expected');
            }
            closeParams(state);
            getToken(state);

            node = new FunctionNode(node, params, optional);
          } else {
            // implicit multiplication like (2+3)(4+5) or sqrt(2)(1+2)
            // don't parse it here but let it be handled by parseImplicitMultiplication
            // with correct precedence
            return node;
          }
        } else if (state.token === '[') {
          // index notation like variable[2, 3]
          openParams(state);
          getToken(state);

          if ((state.token as string) !== ']') {
            params.push(parseAssignment(state));

            // parse a list with parameters
            while ((state.token as string) === ',') {
              getToken(state);
              params.push(parseAssignment(state));
            }
          }

          if ((state.token as string) !== ']') {
            throw createSyntaxError(state, 'Parenthesis ] expected');
          }
          closeParams(state);
          getToken(state);

          node = new AccessorNode(node, new IndexNode(params), optional);
        } else {
          // dot notation like variable.prop
          // consume the `.` (if it was ?., already consumed):
          if (!optional) getToken(state);

          if (!isPropertyWord(state)) {
            let message = 'Property name expected after ';
            message += optional ? 'optional chain' : 'dot';
            throw createSyntaxError(state, message);
          }

          params.push(new ConstantNode(state.token));
          getToken(state);

          const dotNotation = true;
          node = new AccessorNode(node, new IndexNode(params, dotNotation), optional);
        }
      }

      return node;
    }

    /**
     * Parse a single or double quoted string.
     * @returns node
     * @private
     */
    function parseString(state: ParserState): MathNode {
      let node: MathNode;
      let str: string;

      if (state.token === '"' || state.token === "'") {
        str = parseStringToken(state, state.token);

        // create constant
        node = new ConstantNode(str);

        // parse index parameters
        node = parseAccessors(state, node);

        return node;
      }

      return parseMatrix(state);
    }

    /**
     * Parse a string surrounded by single or double quotes
     * @param state
     * @param quote
     */
    function parseStringToken(state: ParserState, quote: '"' | "'"): string {
      let str = '';

      while (currentCharacter(state) !== '' && currentCharacter(state) !== quote) {
        if (currentCharacter(state) === '\\') {
          next(state);

          const char = currentCharacter(state);
          const escapeChar = ESCAPE_CHARACTERS[char];
          if (escapeChar !== undefined) {
            // an escaped control character like \" or \n
            str += escapeChar;
            state.index += 1;
          } else if (char === 'u') {
            // escaped unicode character
            const unicode = state.expression.slice(state.index + 1, state.index + 5);
            if (/^[0-9A-Fa-f]{4}$/.test(unicode)) {
              // test whether the string holds four hexadecimal values
              str += String.fromCharCode(parseInt(unicode, 16));
              state.index += 5;
            } else {
              throw createSyntaxError(state, `Invalid unicode character \\u${unicode}`);
            }
          } else {
            throw createSyntaxError(state, `Bad escape character \\${char}`);
          }
        } else {
          // any regular character
          str += currentCharacter(state);
          next(state);
        }
      }

      getToken(state);
      if (state.token !== quote) {
        throw createSyntaxError(state, `End of string ${quote} expected`);
      }
      getToken(state);

      return str;
    }

    /**
     * parse the matrix
     * @returns node
     * @private
     */
    function parseMatrix(state: ParserState): MathNode {
      let array: MathNode;
      let params: MathNode[];
      let rows: number;
      let cols: number;

      if (state.token === '[') {
        // matrix [...]
        openParams(state);
        getToken(state);

        if ((state.token as string) !== ']') {
          // this is a non-empty matrix
          const row = parseRow(state);

          if ((state.token as string) === ';') {
            // 2 dimensional array
            rows = 1;
            params = [row];

            // the rows of the matrix are separated by dot-comma's
            while ((state.token as string) === ';') {
              getToken(state);

              if ((state.token as string) !== ']') {
                params[rows] = parseRow(state);
                rows++;
              }
            }

            if ((state.token as string) !== ']') {
              throw createSyntaxError(state, 'End of matrix ] expected');
            }
            closeParams(state);
            getToken(state);

            // check if the number of columns matches in all rows
            const rowItems = (row: MathNode): MathNode[] =>
              (row as MathNode & { items: MathNode[] }).items;
            cols = rowItems(params[0]).length;
            for (let r = 1; r < rows; r++) {
              if (rowItems(params[r]).length !== cols) {
                throw createError(
                  state,
                  'Column dimensions mismatch ' +
                    '(' +
                    rowItems(params[r]).length +
                    ' !== ' +
                    cols +
                    ')'
                );
              }
            }

            array = new ArrayNode(params);
          } else {
            // 1 dimensional vector
            if ((state.token as string) !== ']') {
              throw createSyntaxError(state, 'End of matrix ] expected');
            }
            closeParams(state);
            getToken(state);

            array = row;
          }
        } else {
          // this is an empty matrix "[ ]"
          closeParams(state);
          getToken(state);
          array = new ArrayNode([]);
        }

        return parseAccessors(state, array);
      }

      return parseObject(state);
    }

    /**
     * Parse a single comma-separated row from a matrix, like 'a, b, c'
     * @returns node
     */
    function parseRow(state: ParserState): MathNode {
      const params: MathNode[] = [parseAssignment(state)];
      let len = 1;

      while (state.token === ',') {
        getToken(state);

        // parse expression
        if ((state.token as string) !== ']' && (state.token as string) !== ';') {
          params[len] = parseAssignment(state);
          len++;
        }
      }

      return new ArrayNode(params);
    }

    /**
     * parse an object, enclosed in angle brackets{...}, for example {value: 2}
     * @returns node
     * @private
     */
    function parseObject(state: ParserState): MathNode {
      if (state.token === '{') {
        openParams(state);
        let key: string;

        const properties: Record<string, MathNode> = {};
        do {
          getToken(state);

          if ((state.token as string) !== '}') {
            // parse key
            if ((state.token as string) === '"' || (state.token as string) === "'") {
              key = parseStringToken(state, state.token as '"' | "'");
            } else if (isPropertyWord(state)) {
              key = state.token;
              getToken(state);
            } else {
              throw createSyntaxError(state, 'Symbol or string expected as object key');
            }

            // parse key/value separator
            if ((state.token as string) !== ':') {
              throw createSyntaxError(state, 'Colon : expected after object key');
            }
            getToken(state);

            const valueNode = parseAssignment(state);
            if (compatSyntax) {
              // mathjs keeps every key on the node (`properties[key] = ...`), so that
              // compiling `{constructor: 1}` throws `No access to property`. Its
              // assignment to `__proto__` creates no key; define the others as own
              // data properties, which never runs a setter.
              if (key !== '__proto__') {
                Object.defineProperty(properties, key, {
                  value: valueNode,
                  writable: true,
                  enumerable: true,
                  configurable: true,
                });
              }
            } else if (isSafeProperty(properties, key)) {
              setSafeProperty(properties, key, valueNode);
            }
          }
        } while ((state.token as string) === ',');

        if ((state.token as string) !== '}') {
          throw createSyntaxError(state, 'Comma , or bracket } expected after object value');
        }
        closeParams(state);
        getToken(state);

        let node = new ObjectNode(properties);

        // parse index parameters
        node = parseAccessors(state, node);

        return node;
      }

      return parseNumber(state);
    }

    /**
     * parse a number
     * @returns node
     * @private
     */
    function parseNumber(state: ParserState): MathNode {
      if (state.tokenType === TOKENTYPE.NUMBER) {
        // this is a number
        const numberStr = state.token;
        const settings = activeConfig ?? currentConfig(config);
        let numericType =
          settings.number === 'bigint' ? safeNumberType(numberStr, settings) : settings.number;
        let numericText = numberStr;
        if (!compatSyntax && numberStr.charCodeAt(0) === 48 && isRadixLiteralText(numberStr)) {
          // A binary, octal or hexadecimal literal reads exactly: its decimal text goes to the
          // configured type (`0b1.1` is 1.5, Fraction 3/2 or BigNumber 1.5), and an integer
          // literal is a bigint under `number: 'bigint'` (`0xffi8` is -1n). A malformed one is
          // a syntax error at the literal, never a silent NaN.
          const read = readRadixLiteral(numberStr);
          if (read === undefined || !read.ok) {
            throw createSyntaxError(
              state,
              read !== undefined && read.reason === 'range'
                ? `Number literal "${numberStr}" is out of range for its word size`
                : `Invalid number literal "${numberStr}"`
            );
          }
          numericText = radixLiteralDecimalText(read.literal);
          if (settings.number === 'bigint') {
            numericType = read.literal.integer ? 'bigint' : settings.numberFallback;
          }
        }
        getToken(state);

        const value = numeric(numericText, numericType);
        // ±Infinity is an overflow. A decimal point must not sneak past
        // (`1` followed by hundreds of zeros, then `.5` is Infinity).
        // A radix literal reaches here as its decimal text (above); the identifiers
        // Infinity and NaN are symbols.
        // mathjs has no overflow check: `1e999999` is the constant Infinity.
        if (
          !compatSyntax &&
          numericType === 'number' &&
          typeof value === 'number' &&
          (value === Infinity || value === -Infinity)
        ) {
          throw new ParseError(
            `Numeric overflow: "${numberStr.length > 48 ? numberStr.slice(0, 48) + '…' : numberStr}" is out of IEEE-754 range`
          );
        }

        return new ConstantNode(value);
      }

      return parseParentheses(state);
    }

    /**
     * parentheses
     * @returns node
     * @private
     */
    function parseParentheses(state: ParserState): MathNode {
      let node: MathNode;

      // check if it is a parenthesized expression
      if (state.token === '(') {
        // parentheses (...)
        openParams(state);
        getToken(state);

        node = parseAssignment(state); // start again

        if ((state.token as string) !== ')') {
          throw createSyntaxError(state, 'Parenthesis ) expected');
        }
        closeParams(state);
        getToken(state);

        node = new ParenthesisNode(node);
        node = parseAccessors(state, node);
        return node;
      }

      return parseEnd(state);
    }

    /**
     * Evaluated when the expression is not yet ended but expected to end
     * @returns res
     * @private
     */
    function parseEnd(state: ParserState): never {
      if (state.token === '') {
        // syntax error or unexpected end of expression
        throw createSyntaxError(state, 'Unexpected end of expression');
      } else {
        throw createSyntaxError(state, 'Value expected');
      }
    }

    let grammar: WorksheetGrammar | undefined;

    /** The worksheet rules over the rules and node classes of this parser, built on first use. */
    function worksheetRules(): WorksheetGrammar {
      grammar ??= createWorksheetGrammar({
        getToken,
        getTokenSkipNewline,
        openParams,
        closeParams,
        parseExpression: parseConditional,
        parseStatement: parseAssignment,
        parseSum: parseAddSubtract,
        parseAccessors: (state, node) => parseAccessors(state, node),
        syntaxError: createSyntaxError,
        AssignmentNode,
        ConditionalNode,
        FunctionAssignmentNode,
        FunctionNode,
        ParenthesisNode,
        SymbolNode,
        WorksheetNode: worksheetNodeFor(Object.getPrototypeOf(ConstantNode) as new () => MathNode),
      });
      return grammar;
    }

    /**
     * Shortcut for getting the current row value (one based)
     * Returns the line of the currently handled expression
     * @private
     */
    /* TODO: implement keeping track on the row number
  function row () {
    return null
  }
  */

    /**
     * Shortcut for getting the current col value (one based)
     * Returns the column (position) where the last state.token starts
     * @private
     */
    function col(state: ParserState): number {
      return state.index - state.token.length + 1;
    }

    /**
     * Create an error
     * @param state
     * @param message
     * @returns instantiated error
     * @private
     */
    function createSyntaxError(state: ParserState, message: string): ParseError {
      return new ParseError(message, { offset: col(state) - 1, expression: state.expression });
    }

    /**
     * Create an error
     * @param state
     * @param message
     * @returns instantiated error
     * @private
     */
    function createError(state: ParserState, message: string): Error {
      return createSyntaxError(state, message);
    }

    // This factory does not register a string-to-Node conversion. `typed` is often the
    // process-wide `mathTyped`, which holds one converter per type pair, and a converter
    // belongs to the node classes of the typed functions that take a `Node`. The owner of
    // those typed functions registers it, built on its own parse (#937).

    return parse;
  },
  undefined,
  parseDefaults
);
