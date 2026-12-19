import { factory, requireNew } from '../factory/factory.js';
import {
  getDefaultEvaluate,
  getDefaultParse,
  reviveFunctionDefinition,
} from '../evaluator/evaluate.js';
import { getDefaultMathScope } from '../evaluator/default-math-scope.js';
import { isExpressionFunction, isFunction } from '../guards/is.js';
import {
  jsonTagged,
  type JsonTagged,
  createEmptyMap,
  toObject,
} from '@danielsimonjr/mathts-core/internal';

const name = 'Parser';
const dependencies = ['evaluate', 'parse'] as const;

/**
 * The injected `evaluate` dependency: parse + evaluate against a scope map. A parser built
 * with options (`new Parser({ unsafe: true })`) passes them as the third argument.
 */
type EvaluateFn = (
  expr: string | string[],
  scope?: Map<string, unknown>,
  options?: Readonly<Record<string, unknown>>
) => unknown;

/**
 * How `Parser.fromJSON` defines one serialized function (`"f(x) = x^2"`) in a parser scope
 * under the sandbox. It must accept exactly one function definition and validate its body like
 * any expression of a default parser, so a revived parser is as sandboxed as a fresh one. A
 * host passes it in the factory scope as `reviveFunction`, next to its `evaluate` (it is not a
 * mathjs dependency, so the factory's dependency list stays the mathjs one).
 */
type ReviveFunctionFn = (source: string, scope: Map<string, unknown>) => unknown;

/**
 * The per-parser evaluate options (`{ unsafe: true }`, or a host's own options). They live in
 * this map, not on the object, so neither `toJSON` nor an expression can see or change them,
 * and `Parser.fromJSON` never restores them: a revived parser has the default policy.
 */
const parserOptions = new WeakMap<object, Readonly<Record<string, unknown>>>();

/** The subset of the injected `parse` dependency used by the Parser class. */
interface ParseFn {
  isAlpha(c: string, cPrev: string, cNext: string): boolean;
  isDigit(c: string): boolean;
}

/** The JSON of a parser: its variables, and its expression functions as definition text. */
export type ParserJSON = JsonTagged<
  string,
  { variables: Record<string, unknown>; functions: Record<string, string> }
>;

/** A parser: a scope `Map` of variables and functions, and the methods that use it. */
export interface ParserInstance {
  readonly type: 'Parser';
  readonly isParser: true;
  readonly scope: Map<string, unknown>;
  evaluate(expr: string | string[]): unknown;
  get(name: string): unknown;
  getAll(): Record<string, unknown>;
  getAllAsMap(): Map<string, unknown>;
  set(name: string, value: unknown): unknown;
  remove(name: string): void;
  clear(): void;
  toJSON(): ParserJSON;
}

/** The `Parser` class: `new Parser(options?)` and `Parser.fromJSON(json)`. */
export interface ParserConstructor {
  /**
   * @param options - Evaluate options of this parser, passed to every `evaluate` it runs
   *   (`{ unsafe: true }` allows assignment and function definitions). Not serialized.
   */
  new (options?: Readonly<Record<string, unknown>>): ParserInstance;
  /** A parser with the variables and functions of `json`, and the default policy. */
  fromJSON(json: {
    variables?: Record<string, unknown>;
    functions?: Record<string, string>;
  }): ParserInstance;
  readonly prototype: ParserInstance;
}

export const createParserClass = /* #__PURE__ */ factory(
  name,
  [...dependencies],
  ({ evaluate, parse }: { evaluate: EvaluateFn; parse: ParseFn }, supplied): ParserConstructor => {
    const reviveFunction = parserFunctionReviver(supplied);
    /**
     * @constructor Parser
     * Parser contains methods to evaluate or parse expressions, and has a number
     * of convenience methods to get, set, and remove variables from memory. Parser
     * keeps a scope containing variables in memory, which is used for all
     * evaluations.
     *
     * Methods:
     *    const result = parser.evaluate(expr)  // evaluate an expression
     *    const value = parser.get(name)        // retrieve a variable from the parser
     *    const values = parser.getAll()        // retrieve all defined variables
     *    parser.set(name, value)               // set a variable in the parser
     *    parser.remove(name)                   // clear a variable from the
     *                                          // parsers scope
     *    parser.clear()                        // clear the parsers scope
     *
     * Example usage:
     *    const parser = new Parser()
     *    // Note: there is a convenience method which can be used instead:
     *    // const parser = new math.parser()
     *
     *    // evaluate expressions
     *    parser.evaluate('sqrt(3^2 + 4^2)')        // 5
     *    parser.evaluate('sqrt(-4)')               // 2i with the functions package math scope; NaN in this package's default scope
     *    parser.evaluate('2 inch in cm')           // 5.08 cm
     *    parser.evaluate('cos(45 deg)')            // 0.7071067811865476
     *
     *    // define variables and functions
     *    parser.evaluate('x = 7 / 2')              // 3.5
     *    parser.evaluate('x + 3')                  // 6.5
     *    parser.evaluate('f(x, y) = x^y')          // f(x, y)
     *    parser.evaluate('f(2, 3)')                // 8
     *
     *    // get and set variables and functions
     *    const x = parser.get('x')                 // 3.5
     *    const f = parser.get('f')                 // function
     *    const g = f(3, 2)                         // 9
     *    parser.set('h', 500)
     *    const i = parser.evaluate('h / 2')        // 250
     *    parser.set('hello', function (name) {
     *        return 'hello, ' + name + '!'
     *    })
     *    parser.evaluate('hello("user")')          // "hello, user!"
     *
     *    // clear defined functions and variables
     *    parser.clear()
     *
     */
    class Parser implements ParserInstance {
      declare readonly type: ParserInstance['type'];
      declare readonly isParser: ParserInstance['isParser'];
      declare readonly scope: ParserInstance['scope'];
      declare evaluate: ParserInstance['evaluate'];
      declare get: ParserInstance['get'];
      declare getAll: ParserInstance['getAll'];
      declare getAllAsMap: ParserInstance['getAllAsMap'];
      declare set: ParserInstance['set'];
      declare remove: ParserInstance['remove'];
      declare clear: ParserInstance['clear'];
      declare toJSON: ParserInstance['toJSON'];
      static fromJSON: ParserConstructor['fromJSON'];
      constructor(options?: Readonly<Record<string, unknown>>) {
        Object.defineProperty(this, 'scope', {
          value: createEmptyMap(),
          writable: false,
        });
        // The sandbox opt-out is per parser (`new Parser({ unsafe: true })`), never per call.
        if (options !== undefined && options !== null && typeof options === 'object') {
          parserOptions.set(this, Object.freeze({ ...options }));
        }
      }
    }

    /**
     * Attach type information
     */
    Object.assign(Parser.prototype, { type: 'Parser', isParser: true });

    /**
     * Parse and evaluate the given expression
     * @param {string | string[]} expr   A string containing an expression,
     *                                   for example "2+3", or a list with expressions
     * @return {*} result     The result, or undefined when the expression was empty
     * @throws {Error}
     */
    Parser.prototype.evaluate = function (this: ParserInstance, expr: string | string[]): unknown {
      if (typeof expr !== 'string' && !Array.isArray(expr)) {
        throw new TypeError('String or string array expected for parameter "expr"');
      }
      const options = parserOptions.get(this);
      return options === undefined
        ? evaluate(expr, this.scope)
        : evaluate(expr, this.scope, options);
    };

    /**
     * Get a variable (a function or variable) by name from the parsers scope.
     * Returns undefined when not found
     * @param {string} name
     * @return {* | undefined} value
     */
    Parser.prototype.get = function (this: ParserInstance, name: string): unknown {
      if (typeof name !== 'string') {
        throw new TypeError('String expected for parameter "name"');
      }
      return this.scope.has(name) ? this.scope.get(name) : undefined;
    };

    /**
     * Get a map with all defined variables
     * @return {Object} values
     */
    Parser.prototype.getAll = function (this: ParserInstance): Record<string, unknown> {
      return toObject(this.scope);
    };

    /**
     * Get a map with all defined variables
     * @return {Map} values
     */
    Parser.prototype.getAllAsMap = function (this: ParserInstance): Map<string, unknown> {
      return this.scope;
    };

    function isValidVariableName(name: string): boolean {
      if (name.length === 0) {
        return false;
      }

      for (let i = 0; i < name.length; i++) {
        const cPrev = name.charAt(i - 1);
        const c = name.charAt(i);
        const cNext = name.charAt(i + 1);
        const valid = parse.isAlpha(c, cPrev, cNext) || (i > 0 && parse.isDigit(c));

        if (!valid) {
          return false;
        }
      }

      return true;
    }

    /**
     * Set a symbol (a function or variable) by name from the parsers scope.
     * @param {string} name
     * @param {* | undefined} value
     */
    Parser.prototype.set = function (this: ParserInstance, name: string, value: unknown): unknown {
      if (!isValidVariableName(name)) {
        throw new Error(
          `Invalid variable name: '${name}'. Variable names must follow the specified rules.`
        );
      }
      this.scope.set(name, value);
      return value;
    };

    /**
     * Remove a variable from the parsers scope
     * @param {string} name
     */
    Parser.prototype.remove = function (this: ParserInstance, name: string): void {
      this.scope.delete(name);
    };

    /**
     * Clear the scope with variables and functions
     */
    Parser.prototype.clear = function (this: ParserInstance): void {
      this.scope.clear();
    };

    Parser.prototype.toJSON = function (this: ParserInstance): ParserJSON {
      const json = jsonTagged('Parser', {
        variables: {} as Record<string, unknown>,
        functions: {} as Record<string, string>,
      });

      for (const [name, value] of this.scope) {
        if (isFunction(value)) {
          if (!isExpressionFunction(value)) {
            throw new Error(`Cannot serialize external function ${name}`);
          }

          json.functions[name] = `${value.syntax} = ${value.expr}`;
        } else {
          json.variables[name] = value;
        }
      }

      return json;
    };

    /**
     * Revive a parser from its JSON. The parser has the default policy whatever policy the
     * serialized one had: the options are not part of the JSON. Each variable is set by name
     * (a name such as `__proto__` is a plain key of the scope `Map`), and each function is
     * defined through `reviveFunction`, which accepts one function definition whose body
     * passes the sandbox. Without that dependency (a host that supplied its own `evaluate`),
     * the function text is evaluated by the parser, under the host's policy.
     */
    Parser.fromJSON = function (json: {
      variables?: Record<string, unknown>;
      functions?: Record<string, string>;
    }): ParserInstance {
      const parser = new Parser();

      Object.entries(json.variables || {}).forEach(([name, value]) => parser.set(name, value));
      Object.entries(json.functions || {}).forEach(([_name, fn]) => {
        if (typeof fn !== 'string') {
          throw new TypeError('Parser.fromJSON: a function must be given by its definition text');
        }
        if (reviveFunction === undefined) parser.evaluate(fn);
        else reviveFunction(fn, parser.scope);
      });

      return parser;
    };

    return requireNew(Parser);
  },
  { isClass: true },
  (_supplied, missing) => {
    // The default evaluate and parse are the package's own, built on first use.
    const fill: Record<string, unknown> = {};
    if (missing.includes('parse')) fill.parse = getDefaultParse();
    if (missing.includes('evaluate')) fill.evaluate = getDefaultEvaluate();
    return fill;
  }
);

/**
 * The function definer of `Parser.fromJSON` for one factory call: the host's `reviveFunction`,
 * the sandboxed default when the parser uses the package's default `evaluate`, or `undefined`
 * when a host supplied its own `evaluate` without one (that host keeps its own policy).
 */
function parserFunctionReviver(
  supplied: Record<string, unknown> | undefined
): ReviveFunctionFn | undefined {
  const own = supplied?.reviveFunction;
  if (typeof own === 'function') return own as ReviveFunctionFn;
  if (supplied?.evaluate !== undefined) return undefined;
  return (source, scope) =>
    reviveFunctionDefinition(getDefaultParse(), getDefaultMathScope(), source, scope);
}

/** The ready-made `Parser` class (#1571): `createParserClass` at the package's
 *  default config, so `new Parser()` is what the `parser()` factory builds. */
export const Parser = createParserClass();
