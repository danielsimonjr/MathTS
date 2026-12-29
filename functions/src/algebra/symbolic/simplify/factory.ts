import { factory, createEmptyMap, createMap } from '@danielsimonjr/mathts-core/internal';
import {
  configView,
  isParenthesisNode,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
// Load the wildcard predicates before the polynomial and utility factories.
import '../simplify-wildcards.js';
import { tryPolynomialCanonicalForm } from '../../../typed/polynomial/canonical-form.js';
import { createUtil } from '../simplifyUtil.js';
import type { MathNode, SymbolNode, OperatorNode, ParenthesisNode } from '../node-types.js';
import type {
  SimplifyDependencies,
  RewriteRule as SimplifyRule,
  SimplifyOptions,
  RewriteContext as SimplifyContext,
  CanonicalRule,
  ParsedRule,
} from './types.js';
import { isFunctionNode, isOperatorNode, isSymbolNode } from './guards.js';
import { defaultRulesFor } from './rules.js';
import { createMatcher } from './match.js';
import { createVisitor } from './visit.js';

const name = 'simplify';
const dependencies = [
  'typed',
  'parse',
  'equal',
  'resolve',
  'simplifyConstant',
  'simplifyCore',
  'AccessorNode',
  'ArrayNode',
  'ConstantNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'SymbolNode',
  'replacer',
];

/**
 * Build `simplify`. With `canonicalForms` the default rule set also returns the shortcuts of this
 * package: a sum of distinct symbols unchanged, exact radicals kept, and the canonical polynomial
 * form. Without it the result is exactly what the rule list produces.
 */
const buildSimplify =
  (canonicalForms: boolean) =>
  ({
    typed,
    parse,
    equal,
    resolve,
    simplifyConstant,
    simplifyCore,
    AccessorNode,
    ArrayNode,
    FunctionNode,
    IndexNode,
    ObjectNode,
    OperatorNode,
    ParenthesisNode,
    SymbolNode,
    replacer,
  }: SimplifyDependencies) => {
    const {
      hasProperty,
      isCommutative,
      isAssociative,
      mergeContext,
      flatten,
      unflattenr,
      unflattenl,
      createMakeNodeFunction,
      defaultContext,
      realContext,
      positiveContext,
    } = createUtil({ FunctionNode, OperatorNode, SymbolNode });

    /**
     * Simplify an expression tree.
     *
     * A list of rules are applied to an expression, repeating over the list until
     * no further changes are made.
     * It's possible to pass a custom set of rules to the function as second
     * argument. A rule can be specified as an object, string, or function:
     *
     *     const rules = [
     *       { l: 'n1*n3 + n2*n3', r: '(n1+n2)*n3' },
     *       'n1*n3 + n2*n3 -> (n1+n2)*n3',
     *       function (node) {
     *         // ... return a new node or return the node unchanged
     *         return node
     *       }
     *     ]
     *
     * String and object rules consist of a left and right pattern. The left is
     * used to match against the expression and the right determines what matches
     * are replaced with. The main difference between a pattern and a normal
     * expression is that variables starting with the following characters are
     * interpreted as wildcards:
     *
     * - 'n' - Matches any node [Node]
     * - 'c' - Matches a constant literal (5 or 3.2) [ConstantNode]
     * - 'cl' - Matches a constant literal; same as c [ConstantNode]
     * - 'cd' - Matches a decimal literal (5 or -3.2) [ConstantNode or unaryMinus wrapping a ConstantNode]
     * - 'ce' - Matches a constant expression (-5 or √3) [Expressions consisting of only ConstantNodes, functions, and operators]
     * - 'v' - Matches a variable; anything not matched by c (-5 or x) [Node that is not a ConstantNode]
     * - 'vl' - Matches a variable literal (x or y) [SymbolNode]
     * - 'vd' - Matches a non-decimal expression; anything not matched by cd (x or √3) [Node that is not a ConstantNode or unaryMinus that is wrapping a ConstantNode]
     * - 've' - Matches a variable expression; anything not matched by ce (x or 2x) [Expressions that contain a SymbolNode or other non-constant term]
     *
     * The default list of rules is exposed on the function as `simplify.rules`
     * and can be used as a basis to built a set of custom rules. Note that since
     * the `simplifyCore` function is in the default list of rules, by default
     * simplify will convert any function calls in the expression that have
     * operator equivalents to their operator forms.
     *
     * To specify a rule as a string, separate the left and right pattern by '->'
     * When specifying a rule as an object, the following keys are meaningful:
     * - l - the left pattern
     * - r - the right pattern
     * - s - in lieu of l and r, the string form that is broken at -> to give them
     * - repeat - whether to repeat this rule until the expression stabilizes
     * - assuming - gives a context object, as in the 'context' option to
     *     simplify. Every property in the context object must match the current
     *     context in order, or else the rule will not be applied.
     * - imposeContext - gives a context object, as in the 'context' option to
     *     simplify. Any settings specified will override the incoming context
     *     for all matches of this rule.
     *
     * For more details on the theory, see:
     *
     * - [Strategies for simplifying math expressions (Stackoverflow)](https://stackoverflow.com/questions/7540227/strategies-for-simplifying-math-expressions)
     * - [Symbolic computation - Simplification (Wikipedia)](https://en.wikipedia.org/wiki/Symbolic_computation#Simplification)
     *
     *  An optional `options` argument can be passed as last argument of `simplify`.
     *  Currently available options (defaults in parentheses):
     *  - `consoleDebug` (false): whether to write the expression being simplified
     *    and any changes to it, along with the rule responsible, to console
     *  - `context` (simplify.defaultContext): an object giving properties of
     *    each operator, which determine what simplifications are allowed. The
     *    currently meaningful properties are commutative, associative,
     *    total (whether the operation is defined for all arguments), and
     *    trivial (whether the operation applied to a single argument leaves
     *    that argument unchanged). The default context is very permissive and
     *    allows almost all simplifications. Only properties differing from
     *    the default need to be specified; the default context is used as a
     *    fallback. Additional contexts `simplify.realContext` and
     *    `simplify.positiveContext` restrict particular rules for real and
     *    positive inputs. For example, the real context leaves `x/x` alone.
     *    These settings do not guarantee that a rewrite preserves the domain
     *    or value. The real context can still split `(x*y)^(1/2)` into
     *    individual powers, which changes the value at `x = y = -1`.
     *    Check domain conditions before using a rewrite in a proof.
     *  - `exactFractions` (true): whether to try to convert all constants to
     *    exact rational numbers.
     *  - `fractionsLimit` (`Infinity`): when `exactFractions` is true, constants will
     *    be expressed as fractions only when both numerator and denominator
     *    are smaller than `fractionsLimit`.
     *
     * Syntax:
     *
     *     math.simplify(expr)
     *     math.simplify(expr, rules)
     *     math.simplify(expr, rules)
     *     math.simplify(expr, rules, scope)
     *     math.simplify(expr, rules, scope, options)
     *     math.simplify(expr, scope)
     *     math.simplify(expr, scope, options)
     *
     * Examples:
     *
     *     math.simplify('2 * 1 * x ^ (2 - 1)')      // Node "2 * x"
     *     math.simplify('2 * 3 * x', {x: 4})        // Node "24"
     *     const f = math.parse('2 * 1 * x ^ (2 - 1)')
     *     math.simplify(f)                          // Node "2 * x"
     *     math.simplify('0.4 * x', {}, {exactFractions: true})  // Node "x * 2 / 5"
     *     math.simplify('0.4 * x', {}, {exactFractions: false}) // Node "0.4 * x"
     *
     * See also:
     *
     *     simplifyCore, derivative, evaluate, parse, rationalize, resolve
     *
     * @param {Node | string} expr
     *            The expression to be simplified
     * @param {SimplifyRule[]} [rules]
     *            Optional list with custom rules
     * @param {Object} [scope] Optional scope with variables
     * @param {SimplifyOptions} [options] Optional configuration settings
     * @return {Node} Returns the simplified form of `expr`
     */
    // Wrap in try-catch to handle case when both JS and TS versions are loaded
    // in the same process (they share the same typed-function singleton)
    try {
      // createMap accepts the Object/Map values typed-function passes at runtime
      // and returns a Map; expose it under the generic conversion signature.
      typed.addConversion({
        from: 'Object',
        to: 'Map',
        convert: createMap as (value: unknown) => unknown,
      });
    } catch (e: unknown) {
      // Ignore "already exists" error when conversion was registered by another instance
      if (!(e as { message?: string }).message?.includes('already a conversion')) {
        throw e;
      }
    }
    const simplify = typed('simplify', {
      Node: _simplify,
      'Node, Map': (expr: MathNode, scope: Map<string, unknown>) => _simplify(expr, false, scope),
      'Node, Map, Object': (
        expr: MathNode,
        scope: Map<string, unknown>,
        options: SimplifyOptions
      ) => _simplify(expr, false, scope, options),
      'Node, Array': _simplify,
      'Node, Array, Map': _simplify,
      'Node, Array, Map, Object': _simplify,
    }) as TypedFunction & {
      defaultContext?: SimplifyContext;
      realContext?: SimplifyContext;
      positiveContext?: SimplifyContext;
      rules?: SimplifyRule[];
    };
    typed.removeConversion({
      from: 'Object',
      to: 'Map',
      convert: createMap as (value: unknown) => unknown,
    });

    simplify.defaultContext = defaultContext;
    simplify.realContext = realContext;
    simplify.positiveContext = positiveContext;

    function removeParens(node: MathNode): MathNode {
      return node.transform(function (node: MathNode): MathNode {
        return isParenthesisNode(node) ? removeParens((node as ParenthesisNode).content) : node;
      });
    }

    // All constants that are allowed in rules
    const SUPPORTED_CONSTANTS: Record<string, boolean> = {
      true: true,
      false: true,
      e: true,
      i: true,
      Infinity: true,
      LN2: true,
      LN10: true,
      LOG2E: true,
      LOG10E: true,
      NaN: true,
      phi: true,
      pi: true,
      SQRT1_2: true,
      SQRT2: true,
      tau: true,
      // null: false,
      // undefined: false,
      // version: false,
    };

    simplify.rules = defaultRulesFor(simplifyCore, simplifyConstant);

    const defaultRules = simplify.rules.slice();
    const defaultRulesJson = JSON.stringify(defaultRules);
    const defaultContextJson = JSON.stringify(defaultContext);

    /** Snapshot of a rule entry so cached compiled rule lists detect any in-place mutation. */
    type RuleEntrySnapshot =
      | string
      | ((node: MathNode, options?: SimplifyOptions) => MathNode)
      | {
          ref: object;
          s: unknown;
          l: unknown;
          r: unknown;
          repeat: unknown;
          assuming: unknown;
          imposeContext: unknown;
          evaluate: unknown;
        };

    function snapshotRuleEntry(rule: SimplifyRule): RuleEntrySnapshot {
      if (typeof rule === 'string' || typeof rule === 'function') return rule;
      return {
        ref: rule,
        s: rule.s,
        l: rule.l,
        r: rule.r,
        repeat: rule.repeat,
        assuming: rule.assuming,
        imposeContext: rule.imposeContext,
        evaluate: rule.evaluate,
      };
    }

    function snapshotMatchesRules(
      snapshot: readonly RuleEntrySnapshot[],
      rules: readonly SimplifyRule[]
    ): boolean {
      if (snapshot.length !== rules.length) return false;
      for (let i = 0; i < rules.length; i++) {
        const snap = snapshot[i];
        const rule = rules[i];
        if (typeof snap === 'string' || typeof snap === 'function') {
          if (snap !== rule) return false;
        } else {
          if (typeof rule !== 'object' || rule === null || rule !== snap.ref) return false;
          if (
            rule.s !== snap.s ||
            rule.l !== snap.l ||
            rule.r !== snap.r ||
            rule.repeat !== snap.repeat ||
            rule.assuming !== snap.assuming ||
            rule.imposeContext !== snap.imposeContext ||
            rule.evaluate !== snap.evaluate
          ) {
            return false;
          }
        }
      }
      return true;
    }

    const defaultRuleSnapshot = defaultRules.map(snapshotRuleEntry);
    let cachedDefaultBuilt: ParsedRule[] | undefined;

    /** WeakMap cache for custom rule arrays (e.g. `rationalize`) keyed by array reference. */
    interface CustomRuleCacheEntry {
      snapshot: RuleEntrySnapshot[];
      built: ParsedRule[];
    }
    const customRulesCache = new WeakMap<SimplifyRule[], CustomRuleCacheEntry>();

    /** True when every wildcard symbol in `node` appears at most once. */
    function hasAllDistinctPlaceholders(node: MathNode): boolean {
      const seen = new Set<string>();
      const stack: MathNode[] = [node];
      while (stack.length > 0) {
        const cur = stack.pop()!;
        if (isSymbolNode(cur)) {
          const symName = (cur as SymbolNode).name;
          if (!SUPPORTED_CONSTANTS[symName]) {
            if (seen.has(symName)) return false;
            seen.add(symName);
          }
        } else if (isOperatorNode(cur)) {
          const args = cur.args;
          for (let i = 0; i < args.length; i++) stack.push(args[i]);
        } else if (isFunctionNode(cur)) {
          const args = cur.args;
          for (let i = 0; i < args.length; i++) stack.push(args[i]);
        }
      }
      return true;
    }

    /** A sum of distinct free symbols has no term the built-in rules can rewrite. */
    function distinctSymbolSum(node: MathNode): MathNode | undefined {
      if (!isOperatorNode(node) || (node as OperatorNode).fn !== 'add') return undefined;
      const pending: MathNode[] = [node];
      const names = new Set<string>();
      const operands: MathNode[] = [];
      while (pending.length > 0) {
        const term = pending.pop()!;
        if (isSymbolNode(term)) {
          const name = (term as SymbolNode).name;
          if (SUPPORTED_CONSTANTS[name] || names.has(name)) return undefined;
          names.add(name);
          operands.push(term);
        } else if (isOperatorNode(term) && (term as OperatorNode).fn === 'add') {
          const args = (term as OperatorNode).args;
          for (let i = args.length - 1; i >= 0; i--) pending.push(args[i]);
        } else {
          return undefined;
        }
      }
      if (operands.length < 2) return undefined;
      const add = createMakeNodeFunction(node as OperatorNode);
      let result = operands[0];
      for (let i = 1; i < operands.length; i++) result = add([result, operands[i]]);
      return result;
    }

    /**
     * Takes any rule object as allowed by the specification in simplify
     * and puts it in a standard form used by applyRule
     */
    function _canonicalizeRule(
      ruleObject: Exclude<
        SimplifyRule,
        string | ((node: MathNode, options?: SimplifyOptions) => MathNode)
      >,
      context: SimplifyContext | undefined
    ): CanonicalRule {
      const sides = ruleObject.s ? ruleObject.s.split('->') : [ruleObject.l, ruleObject.r];
      const [left, right] = sides;
      if (sides.length !== 2 || left === undefined || right === undefined) {
        throw SyntaxError('Could not parse rule: ' + ruleObject.s);
      }
      const newRule: CanonicalRule = {
        l: removeParens(parse(left)),
        r: removeParens(parse(right)),
      };
      newRule.allDistinctPlaceholders = hasAllDistinctPlaceholders(newRule.l);
      if (isOperatorNode(newRule.l)) {
        newRule.rootOp = newRule.l.op;
        newRule.rootFn = newRule.l.fn;
      } else if (isFunctionNode(newRule.l)) {
        newRule.rootFnName = newRule.l.name;
      }
      if ('imposeContext' in ruleObject && ruleObject.imposeContext) {
        newRule.imposeContext = ruleObject.imposeContext;
      }
      if ('repeat' in ruleObject && ruleObject.repeat !== undefined) {
        newRule.repeat = ruleObject.repeat;
      }
      if ('assuming' in ruleObject && ruleObject.assuming) {
        newRule.assuming = ruleObject.assuming;
      }
      if (ruleObject.evaluate) {
        newRule.evaluate = parse(ruleObject.evaluate as string);
      }

      if (isAssociative(newRule.l, context)) {
        const nonCommutative = !isCommutative(newRule.l, context);
        let leftExpandsym: SymbolNode;
        // Gen. the LHS placeholder used in this NC-context specific expansion rules
        if (nonCommutative) leftExpandsym = _getExpandPlaceholderSymbol();

        const makeNode = createMakeNodeFunction(newRule.l);
        const expandsym = _getExpandPlaceholderSymbol();
        const expandedL = makeNode([newRule.l, expandsym]);
        // Push the expandsym into the deepest possible branch.
        // This helps to match the newRule against nodes returned from getSplits() later on.
        flatten(expandedL as OperatorNode, context);
        unflattenr(expandedL as OperatorNode, context);
        newRule.expanded = {
          l: expandedL,
          r: makeNode([newRule.r, expandsym]),
        };

        // In and for a non-commutative context, attempting with yet additional expansion rules makes
        // way for more matches cases of multi-arg expressions; such that associative rules (such as
        // 'n*n -> n^2') can be applied to exprs. such as 'a * b * b' and 'a * b * b * a'.
        if (nonCommutative) {
          // 'Non-commutative' 1: LHS (placeholder) only
          newRule.expandedNC1 = {
            l: makeNode([leftExpandsym!, newRule.l]),
            r: makeNode([leftExpandsym!, newRule.r]),
          };
          // 'Non-commutative' 2: farmost LHS and RHS placeholders
          newRule.expandedNC2 = {
            l: makeNode([leftExpandsym!, newRule.expanded.l]),
            r: makeNode([leftExpandsym!, newRule.expanded.r]),
          };
        }
      }

      return newRule;
    }

    /**
     * Parse the string array of rules into nodes
     *
     * Example syntax for rules:
     *
     * Position constants to the left in a product:
     * { l: 'n1 * c1', r: 'c1 * n1' }
     * n1 is any Node, and c1 is a ConstantNode.
     *
     * Apply difference of squares formula:
     * { l: '(n1 - n2) * (n1 + n2)', r: 'n1^2 - n2^2' }
     * n1, n2 mean any Node.
     *
     * Short hand notation:
     * 'n1 * c1 -> c1 * n1'
     */
    function _buildRules(
      rules: SimplifyRule[],
      context: SimplifyContext | undefined
    ): ParsedRule[] {
      // Array of rules to be used to simplify expressions
      const ruleSet: ParsedRule[] = [];
      for (let i = 0; i < rules.length; i++) {
        let rule: SimplifyRule = rules[i];
        let newRule: ParsedRule;
        const ruleType = typeof rule;
        switch (ruleType) {
          case 'string':
          case 'object':
            if (ruleType === 'string') {
              rule = { s: rule as string };
            }
            newRule = _canonicalizeRule(
              rule as Exclude<
                SimplifyRule,
                string | ((node: MathNode, options?: SimplifyOptions) => MathNode)
              >,
              context
            );
            break;
          case 'function':
            newRule = rule as (node: MathNode, options?: SimplifyOptions) => MathNode;
            break;
          default:
            throw TypeError('Unsupported type of rule: ' + ruleType);
        }
        // console.log('Adding rule: ' + rules[i])
        // console.log(newRule)
        ruleSet.push(newRule);
      }
      return ruleSet;
    }

    let _lastsym = 0;
    function _getExpandPlaceholderSymbol(): SymbolNode {
      return new SymbolNode('_p' + _lastsym++);
    }

    function _simplify(
      expr: MathNode,
      rules?: SimplifyRule[] | false,
      scope: Map<string, unknown> = createEmptyMap(),
      options: SimplifyOptions = {}
    ): MathNode {
      const debug = options.consoleDebug;
      // Coerce the scope to a NATIVE Map before `resolve`. simplify's Object→Map
      // conversion (and callers like `rationalize`, which pass `{}`) yield an
      // `ObjectWrappingMap`, but core's typed universe never registers a
      // duck-typing `Map` type — so `resolve`'s `Map` signature falls back to
      // typed-function's strict `instanceof Map` and rejects the wrapper as
      // "any". A native Map passes. (Converting via `createMap` doesn't help — it
      // returns the wrapper unchanged when the input is already Map-like.)
      if (scope != null && !(scope instanceof Map)) {
        const native = new Map<string, unknown>();
        const sm = scope as {
          forEach?: (cb: (value: unknown, key: unknown) => void) => void;
        };
        if (typeof sm.forEach === 'function') {
          sm.forEach((value, key) => native.set(key as string, value));
        } else {
          for (const [key, value] of Object.entries(scope as Record<string, unknown>)) {
            native.set(key, value);
          }
        }
        scope = native;
      }
      const selectedRules = rules || simplify.rules!;
      let res = removeParens(resolve(expr, scope));
      const usesDefaultRules = canonicalForms && (!rules || rules === simplify.rules);
      // Parsed literals capture the active numeric type. Reuse only ordinary
      // number rules, so a runWithConfig overlay cannot borrow or seed them.
      // Associativity and commutativity also determine the expanded patterns.
      const canCacheRules =
        configView.number === 'number' &&
        options.context === undefined &&
        JSON.stringify(defaultContext) === defaultContextJson;
      const isUnmodifiedDefault =
        usesDefaultRules &&
        canCacheRules &&
        snapshotMatchesRules(defaultRuleSnapshot, selectedRules);
      if (canonicalForms && !debug && isUnmodifiedDefault) {
        const sum = distinctSymbolSum(res);
        // simplify.rules is public and mutable. Keep custom and edited rules on the general path.
        if (sum && JSON.stringify(selectedRules) === defaultRulesJson) {
          return sum;
        }
      }
      let retainedRadical = false;
      const exactFolding =
        usesDefaultRules && options.exactFractions !== false
          ? {
              ...options,
              onRetainedRadical: () => {
                retainedRadical = true;
              },
            }
          : options;

      let builtRules: ParsedRule[];
      if (isUnmodifiedDefault) {
        if (!cachedDefaultBuilt) {
          _lastsym = 0;
          const effectiveRules = [
            ...selectedRules,
            { l: 'sin(n)^2 + cos(n)^2', r: '1' },
            { l: 'cosh(n)^2 - sinh(n)^2', r: '1' },
            { l: 'sec(n)^2 - tan(n)^2', r: '1' },
            { l: 'csc(n)^2 - cot(n)^2', r: '1' },
          ];
          cachedDefaultBuilt = _buildRules(effectiveRules, undefined);
        }
        builtRules = cachedDefaultBuilt;
      } else if (!usesDefaultRules && canCacheRules && Array.isArray(selectedRules)) {
        const hit = customRulesCache.get(selectedRules);
        if (hit && snapshotMatchesRules(hit.snapshot, selectedRules)) {
          builtRules = hit.built;
        } else {
          _lastsym = 0;
          builtRules = _buildRules(selectedRules, options.context);
          customRulesCache.set(selectedRules, {
            snapshot: selectedRules.map(snapshotRuleEntry),
            built: builtRules,
          });
        }
      } else {
        _lastsym = 0;
        const effectiveRules = usesDefaultRules
          ? [
              ...selectedRules,
              { l: 'sin(n)^2 + cos(n)^2', r: '1' },
              { l: 'cosh(n)^2 - sinh(n)^2', r: '1' },
              { l: 'sec(n)^2 - tan(n)^2', r: '1' },
              { l: 'csc(n)^2 - cot(n)^2', r: '1' },
            ]
          : selectedRules;
        builtRules = _buildRules(effectiveRules, options.context);
      }

      const visited: Record<string, boolean> = {};
      let str = res.toString({ parenthesis: 'all' });
      while (!visited[str]) {
        visited[str] = true;
        let laststr = str;
        if (debug) console.log('Working on: ', str);
        let isFlattened = false;
        for (let i = 0; i < builtRules.length; i++) {
          let rulestr = '';
          const currentRule = builtRules[i];
          if (typeof currentRule === 'function') {
            if (isFlattened) {
              unflattenl(res as MathNode & { args?: MathNode[] }, options.context);
              isFlattened = false;
            }
            res = currentRule(
              res,
              currentRule === simplifyConstant || currentRule === simplifyCore
                ? exactFolding
                : options
            );
            if (debug) rulestr = currentRule.name;
          } else {
            if (!isFlattened) {
              flatten(res as MathNode & { args?: MathNode[] }, options.context);
              isFlattened = true;
            }
            const nextRes = applyRule(res, currentRule, options.context);
            if (nextRes !== res) {
              res = nextRes;
              flatten(res as MathNode & { args?: MathNode[] }, options.context);
            }
            if (debug) {
              rulestr = `${currentRule.l.toString()} -> ${currentRule.r.toString()}`;
            }
          }
          if (debug) {
            if (isFlattened) {
              unflattenl(res as MathNode & { args?: MathNode[] }, options.context);
              isFlattened = false;
            }
            const newstr = res.toString({ parenthesis: 'all' });
            if (newstr !== laststr) {
              console.log('Applying', rulestr, 'produced', newstr);
              laststr = newstr;
            }
          }
        }
        if (isFlattened) {
          /* Use left-heavy binary tree internally,
           * since custom rule functions may expect it
           */
          unflattenl(res as MathNode & { args?: MathNode[] }, options.context);
        }
        str = res.toString({ parenthesis: 'all' });
      }
      // A caller that passes its own rules (rationalize does) asks for exactly those rules. The
      // canonical (factored) form belongs to the default rule set: applied to a custom rule set it
      // factors the polynomial that rationalize has just expanded ((x+1)*(x+2) never reaches x^2+3*x+2).
      if (retainedRadical) {
        res = simplifyConstant(res, options);
        str = res.toString({ parenthesis: 'all' });
      }
      if (usesDefaultRules && /\^\s*2\b/.test(str) && /[+-]/.test(str)) {
        const canonical = tryPolynomialCanonicalForm(str);
        if (canonical && canonical !== str) {
          return parse(canonical);
        }
      }
      return res;
    }

    const _ruleMatch = createMatcher(
      equal,
      replacer,
      createMakeNodeFunction,
      isAssociative,
      isCommutative,
      SUPPORTED_CONSTANTS
    );
    const applyRule = createVisitor(
      ParenthesisNode,
      ArrayNode,
      AccessorNode,
      IndexNode,
      ObjectNode,
      hasProperty,
      mergeContext,
      _ruleMatch
    );
    return simplify;
  };

export const createSimplify = /* #__PURE__ */ factory(name, dependencies, buildSimplify(true));

/** `simplify` as the rule list alone defines it: no canonical-form shortcut is applied. */
export const createRuleListSimplify = /* #__PURE__ */ factory(
  name,
  dependencies,
  buildSimplify(false)
);
