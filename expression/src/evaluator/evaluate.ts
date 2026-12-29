/**
 * Expression evaluator for MathTS.
 *
 * Provides a high-level evaluate function that parses an expression string
 * and evaluates it against a math scope.
 *
 * @packageDocumentation
 */

import { compile } from '../compiler/compile.js';
import { MAX_COMPILE_DEPTH } from '../sandbox/limits.js';
import { getTrustedMathFunctions, sanitizeEvaluateResult } from '../sandbox/safe-result.js';
import { createParse, type ParseOptions } from '../parsing/parse.js';
import { getDefaultMathScope } from './default-math-scope.js';
import { MUTATING_LIST_METHODS } from '../sandbox/customs.js';
import type { CompiledExpression, Scope } from '../compiler/compile.js';
import type { MathNode } from '../node/Node.js';
import { isWorksheetNode } from '../node/worksheet-node-shape.js';

let defaultParse: ReturnType<typeof createParse> | undefined;

/** The default parse function. It is built once, on first use. */
export function getDefaultParse(): (expr: string, options?: ParseOptions) => MathNode {
  defaultParse ??= createParse();
  return defaultParse;
}

let defaultEvaluate: ReturnType<typeof createEvaluate> | undefined;

/** The default evaluate function: the default parse with the default math scope. */
export function getDefaultEvaluate(): ReturnType<typeof createEvaluate> {
  defaultEvaluate ??= createEvaluate();
  return defaultEvaluate;
}

/** Evaluate policy: `'safe'` (default validator) or `'compat'` (no validator). */
export type EvaluatePolicy = 'safe' | 'compat';

/**
 * Options accepted by evaluate / compileExpression.
 *
 * @property unsafe - When `true`, disables the pre-compile AST validator.
 *   The validator otherwise rejects assignments, function definitions, and
 *   calls to high-risk builtins (`import`, `createUnit`, `evaluate`, …).
 *   Only opt out when the host is providing trusted, hand-authored input.
 * @property safe - When `true`, forces the safe policy (validator and result
 *   sanitizer on). Passing this together with `unsafe: true` throws a
 *   `TypeError` before the expression is parsed.
 * @property policy - `'compat'` runs the mathjs-compatible policy: no AST validator and
 *   no result sanitizer, with a scope that may expose the expression-building
 *   names. `'safe'` is the default validator-plus-sanitizer policy.
 * @property definitions - When `true`, the safe policy also takes definitions: `x = 2`,
 *   `A[1] = 2`, `f(x) = x^2` and a block of them, which write into the scope of the call.
 *   Everything else stays as in the safe policy: the forbidden functions, the writes to a
 *   property (`a.b = 2`) and the methods that change their receiver throw, and the result is
 *   sanitized.
 */
export interface EvaluateOptions {
  unsafe?: boolean;
  definitions?: boolean;
  safe?: boolean;
  policy?: EvaluatePolicy;
}

/** How one evaluate / compile run treats untrusted shapes. */
type PolicyMode = 'validate' | 'define' | 'skip';

/**
 * Resolve the policy of one call. `unsafe: true` and `policy: 'compat'` both
 * skip the validator and the sanitizer; `safe: true` forces the safe policy.
 * The combination of `safe` and `unsafe` is rejected before any parse. Exported
 * so a host that picks a runner (safe or compat scope) can validate the options
 * with the same rule the runner applies.
 */
export function resolveMode(options?: EvaluateOptions): PolicyMode {
  const checked = options?.definitions === true ? 'define' : 'validate';
  if (options?.safe === true) {
    if (options.unsafe === true) {
      throw new TypeError('Pass either `{ safe: true }` or `{ unsafe: true }`, not both');
    }
    return checked;
  }
  return options?.unsafe === true || options?.policy === 'compat' ? 'skip' : checked;
}

/**
 * Names of forbidden top-level functions. Mirrors math-mcp's
 * `validateVariableName` blocklist plus the Mathjs RCE-vector functions
 * that build/eval other expressions at runtime.
 */
const FORBIDDEN_FUNCTIONS: ReadonlySet<string> = new Set([
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'compile',
  'typed',
  'simplify',
  'derivative',
  'help',
  'chain',
]);

/** The worksheet nodes that write a name of the scope. */
const DEFINING_KINDS: ReadonlySet<string> = new Set(['element', 'global', 'for']);

/** True for `x = v` and `x[i] = v`; false for `x.p = v` and for a target inside another value. */
function isNamedTarget(assignment: Record<string, unknown>): boolean {
  const { object, index } = assignment as {
    object?: { isSymbolNode?: unknown };
    index?: { isObjectProperty?: () => boolean } | null;
  };
  return object?.isSymbolNode === true && (!index || index.isObjectProperty?.() !== true);
}

/**
 * Walk an AST and throw on dangerous shapes.
 *
 * Default-safe rules:
 *   - AssignmentNode  → reject (mutating scope from an untrusted expression)
 *   - FunctionAssignmentNode → reject (`f(x) = …` lets payloads define captures)
 *   - FunctionNode whose name is in {@link FORBIDDEN_FUNCTIONS} → reject
 *   - method call of an Array mutator ({@link MUTATING_LIST_METHODS}: `a.push(x)`) → reject
 *
 * Caller can opt out with `{ unsafe: true }`, or allow only the definitions with
 * `{ definitions: true }`: an assignment to a name or to an element of a named array, and a
 * function definition.
 */
export function validateAst(node: unknown, definitions = false, depth = 0): void {
  if (node === null || node === undefined || typeof node !== 'object') {
    return;
  }
  // The walk runs before compile, so it enforces the same depth cap: a left-deep chain such as
  // `1+1+...+1` is built iteratively by the parser and can be far deeper than compile accepts.
  if (depth >= MAX_COMPILE_DEPTH) {
    throw new Error(`expression exceeds compile depth ${MAX_COMPILE_DEPTH}`);
  }

  const n = node as Record<string, unknown>;

  // Hard rejections.
  if (isWorksheetNode(node) && !definitions && DEFINING_KINDS.has(node.kind)) {
    throw new Error(
      'Security: definitions are disabled. Pass `{ definitions: true }` to allow them.'
    );
  }
  if (n.isAssignmentNode === true && !(definitions && isNamedTarget(n))) {
    throw new Error(
      'Security: assignment expressions are disabled. Pass `{ unsafe: true }` to opt out.'
    );
  }
  if (n.isFunctionAssignmentNode === true && !definitions) {
    throw new Error(
      'Security: function definitions (FunctionAssignmentNode) are disabled. ' +
        'Pass `{ unsafe: true }` to opt out.'
    );
  }
  if (n.isFunctionNode === true) {
    const fn = n.fn as { isSymbolNode?: boolean; name?: unknown } | undefined;
    const fnName: string | undefined =
      (fn && typeof fn === 'object' && fn.isSymbolNode && typeof fn.name === 'string'
        ? fn.name
        : undefined) || (typeof n.name === 'string' ? n.name : undefined);
    if (fnName && FORBIDDEN_FUNCTIONS.has(fnName)) {
      throw new Error(
        `Security: call to forbidden function "${fnName}" is disabled. ` +
          'Pass `{ unsafe: true }` to opt out.'
      );
    }
    // `a.push(x)` writes into the caller's Array, as `a[1] = x` does: refused with assignment.
    const isMethodCall = fn !== undefined && fn !== null && fn.isSymbolNode !== true;
    if (isMethodCall && fnName && MUTATING_LIST_METHODS.has(fnName)) {
      throw new Error(
        `Security: the method "${fnName}" changes its receiver, like an assignment, and is ` +
          'disabled. Pass `{ unsafe: true }` to opt out.'
      );
    }
  }

  // Recurse into children. Each AST node exposes `forEach`, but mock test
  // nodes don't, so fall back to walking known relational/structural fields.
  if (typeof n.forEach === 'function') {
    try {
      (n.forEach as (callback: (child: unknown) => void) => void)((child) =>
        validateAst(child, definitions, depth + 1)
      );
      return;
    } catch (err) {
      // Re-throw security and limit errors; absorb forEach incompatibilities. A RangeError must
      // not be absorbed: the fallback below re-walks the subtree, so every stack overflow at depth
      // d doubled the work and a 2,000-term sum ran for minutes.
      if (
        err instanceof RangeError ||
        (err instanceof Error &&
          (err.message.startsWith('Security:') || err.message.startsWith('expression exceeds')))
      ) {
        throw err;
      }
    }
  }

  // Manual recursion for plain mock nodes used in tests.
  for (const key of [
    'object',
    'index',
    'value',
    'expr',
    'condition',
    'trueExpr',
    'falseExpr',
    'content',
    'fn',
    'start',
    'end',
    'step',
  ]) {
    if (key in n) validateAst(n[key], definitions, depth + 1);
  }
  for (const key of ['args', 'items', 'params']) {
    const arr = n[key];
    if (Array.isArray(arr)) for (const child of arr) validateAst(child, definitions, depth + 1);
  }
  if (Array.isArray(n.blocks)) {
    for (const b of n.blocks)
      validateAst(b && (b as { node?: unknown }).node, definitions, depth + 1);
  }
  if (n.properties && typeof n.properties === 'object') {
    const properties = n.properties as Record<string, unknown>;
    for (const k of Object.keys(properties)) validateAst(properties[k], definitions, depth + 1);
  }
}

/**
 * Define one serialized expression function in a scope under the sandbox: the text must parse
 * to exactly one function definition (`f(x) = x^2`), and its body must pass the same validator
 * as a default expression (no assignment, no nested definition, no forbidden call). The body
 * is compiled against `mathScope`, which must be the sandboxed namespace of the caller. This is
 * how `Parser.fromJSON` restores the functions of a serialized parser: the definition itself is
 * allowed (it only puts a function into the parser's own scope, which `parser.set` can do too),
 * and everything the function can compute is what a sandboxed expression can compute.
 *
 * @param parseFn - The parse function.
 * @param mathScope - The sandboxed math namespace the body resolves against.
 * @param source - The definition text, as `Parser#toJSON` writes it.
 * @param scope - The scope that receives the function.
 * @returns The defined function.
 * @throws Error - When the text is not one function definition, or its body fails the sandbox.
 */
export function reviveFunctionDefinition(
  parseFn: (expr: string) => MathNode,
  mathScope: Record<string, unknown>,
  source: string,
  scope: Record<string, unknown> | Scope
): unknown {
  const node = parseFn(source) as MathNode & {
    isFunctionAssignmentNode?: boolean;
    expr?: MathNode;
  };
  if (node.isFunctionAssignmentNode !== true || node.expr === undefined) {
    throw new Error(
      'Security: a serialized parser function must be one function definition such as "f(x) = x^2"'
    );
  }
  validateAst(node.expr);
  return compile(node, mathScope).evaluate(scope);
}

/** Maximum compiled expressions kept per (namespace, parser) pair. */
const COMPILE_CACHE_SIZE = 256;

type CompileCache = Map<string, CompiledExpression>;

/**
 * Compiled-expression caches, keyed by namespace identity and then parser
 * identity (so namespaces never share entries and are collectable). Entries are
 * created only after `validateAst` and `compile` both succeeded. Assumption:
 * a namespace is not mutated after expressions were compiled against it (the
 * compiler binds operator functions at compile time).
 */
const compileCaches = new WeakMap<object, WeakMap<object, CompileCache>>();

function cacheFor(mathScope: object, parseFn: object): CompileCache {
  let byParser = compileCaches.get(mathScope);
  if (!byParser) {
    byParser = new WeakMap();
    compileCaches.set(mathScope, byParser);
  }
  let cache = byParser.get(parseFn);
  if (!cache) {
    cache = new Map();
    byParser.set(parseFn, cache);
  }
  return cache;
}

/** The evaluate function that `createEvaluate` returns. */
export interface EvaluateFunction {
  (expr: string, scope?: Record<string, unknown> | Scope, options?: EvaluateOptions): unknown;
  (exprs: string[], scope?: Record<string, unknown> | Scope, options?: EvaluateOptions): unknown[];
}

/**
 * Create an evaluate function bound to a math scope and parse function.
 *
 * Both arguments are optional. A missing `parseFn` is the default parse, and a
 * missing `mathScope` is the default math scope. The two are independent: the
 * expression resolves its symbols and functions against `mathScope`, whatever
 * built the parse tree. A parse function built on a custom scope needs that
 * scope here too: `createEvaluate(createParse(math), math)`.
 *
 * @param parseFn - The parse function (from createParse factory). Optional.
 * @param mathScope - Math namespace with functions and constants. Optional.
 * @returns An evaluate function
 *
 * @example
 * ```ts
 * const mathScope = { add: (a, b) => a + b, pi: Math.PI, sin: Math.sin };
 * const evaluate = createEvaluate(parse, mathScope);
 * evaluate('2 + 3');         // 5
 * evaluate('sin(pi / 2)');   // 1
 * evaluate('x^2', { x: 3 }); // 9
 * ```
 */
export function createEvaluate(
  parseFn?: (expr: string) => MathNode,
  mathScope?: Record<string, unknown>,
  cacheKey?: () => string
): EvaluateFunction;
/**
 * The same factory with required arguments. It types `Parameters<typeof createEvaluate>`
 * as the two required parameters, as the factory did before the defaults existed.
 */
export function createEvaluate(
  parseFn: (expr: string) => MathNode,
  mathScope: Record<string, unknown>,
  cacheKey?: () => string
): EvaluateFunction;
export function createEvaluate(
  parseFn?: (expr: string) => MathNode,
  mathScope?: Record<string, unknown>,
  /**
   * Optional fingerprint of the state `parseFn` depends on besides the text
   * (for example the live `number` / `precision` config, which decides the
   * numeric type of literals at parse time). Called on every evaluate; its
   * value becomes part of the cache key, so a parse made under one config is
   * never reused under another. Omit when `parseFn` is a pure function of its
   * input.
   */
  cacheKey?: () => string
): EvaluateFunction {
  const parse: (expr: string) => MathNode = parseFn ?? getDefaultParse();
  const mathNamespace: Record<string, unknown> = mathScope ?? getDefaultMathScope();

  /**
   * Evaluate a math expression string.
   *
   * @param expr - Expression string to evaluate (e.g., '2 + 3', 'sin(pi/2)')
   * @param scope - Optional scope with variable bindings (e.g., { x: 3 })
   * @param options - Optional flags ({@link EvaluateOptions})
   * @returns The result of evaluating the expression
   */
  function evaluate(
    expr: string,
    scope?: Record<string, unknown> | Scope,
    options?: EvaluateOptions
  ): unknown;
  /**
   * Evaluate multiple expression strings.
   *
   * @param exprs - Array of expression strings
   * @param scope - Optional scope with variable bindings
   * @param options - Optional flags
   * @returns Array of results
   */
  function evaluate(
    exprs: string[],
    scope?: Record<string, unknown> | Scope,
    options?: EvaluateOptions
  ): unknown[];
  /**
   * Evaluates one expression string, or maps each string in an array, with the given scope and options.
   *
   * @param exprOrExprs - One expression string or an array of expression strings
   * @param scope - Optional scope with variable bindings
   * @param options - Optional flags
   * @returns One result, or an array of results
   */
  function evaluate(
    exprOrExprs: string | string[],
    scope?: Record<string, unknown> | Scope,
    options?: EvaluateOptions
  ): unknown | unknown[] {
    if (Array.isArray(exprOrExprs)) {
      return exprOrExprs.map((expr) => evaluateOne(expr, scope, options));
    }
    return evaluateOne(exprOrExprs, scope, options);
  }

  const cache = cacheFor(mathNamespace, parse);
  let trusted: Set<unknown> | undefined;
  const getTrusted = (): Set<unknown> => (trusted ??= getTrustedMathFunctions(mathNamespace));
  let lastKey: string | undefined;
  let lastCompiled: CompiledExpression | undefined;

  function evaluateOne(
    expr: string,
    scope?: Record<string, unknown> | Scope,
    options?: EvaluateOptions
  ): unknown {
    const mode = resolveMode(options);
    // Compiles of the same text under two policies are distinct entries.
    const prefix =
      mode === 'skip' ? (options?.unsafe === true ? 'u:' : 'm:') : mode === 'define' ? 'd:' : 's:';
    const key = cacheKey ? prefix + cacheKey() + '\u0000' + expr : prefix + expr;
    let compiled: CompiledExpression | undefined;
    if (key === lastKey && lastCompiled !== undefined) {
      compiled = lastCompiled;
    } else {
      compiled = cache.get(key);
      if (compiled !== undefined) {
        // refresh recency (Map iterates in insertion order)
        cache.delete(key);
        cache.set(key, compiled);
      } else {
        const node = parse(expr);
        if (mode !== 'skip') validateAst(node, mode === 'define');
        compiled = compile(node, mathNamespace);
        cache.set(key, compiled);
        if (cache.size > COMPILE_CACHE_SIZE) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
        }
      }
      lastKey = key;
      lastCompiled = compiled;
    }
    const result = compiled.evaluate(scope);
    if (mode === 'skip' || result === null || result === undefined) return result;
    const t = typeof result;
    if (t === 'number' || t === 'boolean' || t === 'string' || t === 'bigint') return result;
    return sanitizeEvaluateResult(result, undefined, getTrusted);
  }

  return evaluate;
}

/**
 * Compile an expression string into a reusable CompiledExpression.
 *
 * @param parseFn - The parse function
 * @param mathScope - Math namespace
 * @param expr - Expression string
 * @param options - Optional flags ({@link EvaluateOptions})
 * @returns CompiledExpression that can be evaluated multiple times with different scopes
 *
 * @example
 * ```ts
 * const compiled = compileExpression(parse, mathScope, 'x^2 + y');
 * compiled.evaluate({ x: 2, y: 1 }); // 5
 * compiled.evaluate({ x: 3, y: 2 }); // 11
 * ```
 */
/** Factory form: explicit parse function and math scope. */
export function compileExpressionWithDeps(
  parseFn: (expr: string) => MathNode,
  mathScope: Record<string, unknown>,
  expr: string,
  options?: EvaluateOptions
): CompiledExpression {
  const node = parseFn(expr);
  const mode = resolveMode(options);
  if (mode !== 'skip') validateAst(node, mode === 'define');
  const compiled = compile(node, mathScope);
  if (mode === 'skip') return compiled;
  let trusted: Set<unknown> | undefined;
  const getTrusted = (): Set<unknown> => (trusted ??= getTrustedMathFunctions(mathScope));
  return {
    evaluate(scope?: Record<string, unknown> | Scope): unknown {
      const result = compiled.evaluate(scope);
      if (result === null || result === undefined) return result;
      const t = typeof result;
      if (t === 'number' || t === 'boolean' || t === 'string' || t === 'bigint') return result;
      return sanitizeEvaluateResult(result, undefined, getTrusted);
    },
  };
}
