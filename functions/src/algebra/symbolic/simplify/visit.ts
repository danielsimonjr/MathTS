import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import { isParenthesisNode } from '@danielsimonjr/mathts-core/factory-substrate';
import type { createUtil } from '../simplifyUtil.js';
import type {
  MathNode,
  SymbolNode,
  ParenthesisNode,
  ArrayNode,
  AccessorNode,
  IndexNode,
  ObjectNode,
} from '../node-types.js';
import type {
  NodeLike,
  SimplifyDependencies,
  RewriteContext as SimplifyContext,
  CanonicalRule,
} from './types.js';
import {
  isOperatorNode,
  isFunctionNode,
  isArrayNode,
  isObjectNode,
  isAccessorNode,
  isIndexNode,
} from './guards.js';
import type { createMatcher } from './match.js';

/** Apply a rule recursively to the supported node kinds. */
export function createVisitor(
  ParenthesisNode: SimplifyDependencies['ParenthesisNode'],
  ArrayNode: SimplifyDependencies['ArrayNode'],
  AccessorNode: SimplifyDependencies['AccessorNode'],
  IndexNode: SimplifyDependencies['IndexNode'],
  ObjectNode: SimplifyDependencies['ObjectNode'],
  hasProperty: ReturnType<typeof createUtil>['hasProperty'],
  mergeContext: ReturnType<typeof createUtil>['mergeContext'],
  _ruleMatch: ReturnType<typeof createMatcher>
) {
  function mapRule(
    nodes: MathNode[] | undefined,
    rule: CanonicalRule,
    context: SimplifyContext | undefined,
    mergedContext: SimplifyContext | undefined
  ): MathNode[] | undefined {
    let resNodes = nodes;
    if (nodes) {
      // Reassign from the narrowed `nodes` so `resNodes` is known non-undefined.
      resNodes = nodes;
      for (let i = 0; i < nodes.length; ++i) {
        const newNode = applyRuleNode(nodes[i], rule, context, mergedContext);
        if (newNode !== nodes[i]) {
          if (resNodes === nodes) {
            resNodes = nodes.slice();
          }
          resNodes[i] = newNode;
        }
      }
    }
    return resNodes;
  }

  function applyRuleNode(
    node: MathNode,
    rule: CanonicalRule,
    context: SimplifyContext | undefined,
    mergedContext: SimplifyContext | undefined
  ): MathNode {
    // Do not clone node unless we find a match
    let res = node;

    // First replace our child nodes with their simplified versions
    // If a child could not be simplified, applying the rule to it
    // will have no effect since the node is returned unchanged
    if (isOperatorNode(res) || isFunctionNode(res)) {
      const newArgs = mapRule((res as NodeLike).args, rule, context, mergedContext);
      if (newArgs !== (res as NodeLike).args) {
        res = res.clone();
        (res as NodeLike).args = newArgs!;
      }
    } else if (isParenthesisNode(res)) {
      if ((res as ParenthesisNode).content) {
        const newContent = applyRuleNode(
          (res as ParenthesisNode).content,
          rule,
          context,
          mergedContext
        );
        if (newContent !== (res as ParenthesisNode).content) {
          res = new ParenthesisNode(newContent);
        }
      }
    } else if (isArrayNode(res)) {
      const newItems = mapRule((res as ArrayNode).items, rule, context, mergedContext);
      if (newItems !== (res as ArrayNode).items) {
        res = new ArrayNode(newItems!);
      }
    } else if (isAccessorNode(res)) {
      let newObj = (res as AccessorNode).object;
      if ((res as AccessorNode).object) {
        newObj = applyRuleNode((res as AccessorNode).object, rule, context, mergedContext);
      }
      let newIndex = (res as AccessorNode).index;
      if ((res as AccessorNode).index) {
        newIndex = applyRuleNode(
          (res as AccessorNode).index,
          rule,
          context,
          mergedContext
        ) as IndexNode;
      }
      if (newObj !== (res as AccessorNode).object || newIndex !== (res as AccessorNode).index) {
        res = new AccessorNode(newObj, newIndex);
      }
    } else if (isIndexNode(res)) {
      const newDims = mapRule((res as IndexNode).dimensions, rule, context, mergedContext);
      if (newDims !== (res as IndexNode).dimensions) {
        res = new IndexNode(newDims!) as MathNode;
      }
    } else if (isObjectNode(res)) {
      let changed = false;
      const newProps: Record<string, MathNode> = {};
      for (const prop in (res as ObjectNode).properties) {
        newProps[prop] = applyRuleNode(
          (res as ObjectNode).properties[prop],
          rule,
          context,
          mergedContext
        );
        if (newProps[prop] !== (res as ObjectNode).properties[prop]) {
          changed = true;
        }
      }
      if (changed) {
        res = new ObjectNode(newProps);
      }
    }

    // O(1) root-node kind filter: if the rule's LHS is an OperatorNode or FunctionNode,
    // `expanded`, `expandedNC1`, and `expandedNC2` share the same root op/fn/name.
    const canMatchRoot =
      rule.rootOp !== undefined
        ? isOperatorNode(res) && res.op === rule.rootOp && res.fn === rule.rootFn
        : rule.rootFnName !== undefined
          ? isFunctionNode(res) && res.name === rule.rootFnName
          : true;

    // Try to match a rule against this node (short-circuiting at the first match).
    let repl = rule.r;
    const allDistinct = rule.allDistinctPlaceholders;
    let matches = canMatchRoot
      ? _ruleMatch(rule.l, res, mergedContext, false, true, allDistinct)[0]
      : undefined;

    // If the rule is associative operator, we can try matching it while allowing additional terms.
    // This allows us to match rules like 'n+n' to the expression '(1+x)+x' or even 'x+1+x' if the operator is commutative.
    if (canMatchRoot && !matches && rule.expanded) {
      repl = rule.expanded.r;
      matches = _ruleMatch(rule.expanded.l, res, mergedContext, false, true, allDistinct)[0];
    }
    // Additional, non-commutative context expansion-rules
    if (canMatchRoot && !matches && rule.expandedNC1) {
      repl = rule.expandedNC1.r;
      matches = _ruleMatch(rule.expandedNC1.l, res, mergedContext, false, true, allDistinct)[0];
      if (!matches) {
        // Existence of NC1 implies NC2 (both are assigned together in the
        // non-commutative branch of _canonicalizeRule), so NC2 is defined here.
        repl = rule.expandedNC2!.r;
        matches = _ruleMatch(rule.expandedNC2!.l, res, mergedContext, false, true, allDistinct)[0];
      }
    }

    if (matches) {
      // Create a new node by cloning the rhs of the matched rule
      // we keep any implicit multiplication state if relevant
      const implicit = (res as NodeLike).implicit;
      res = repl.clone();
      if (implicit && 'implicit' in repl) {
        (res as NodeLike).implicit = true;
      }

      // Replace placeholders with their respective nodes without traversing deeper into the replaced nodes
      res = res.transform(function (n: MathNode): MathNode {
        if (
          (n as SymbolNode).isSymbolNode &&
          hasOwnProperty(matches.placeholders, (n as SymbolNode).name)
        ) {
          return matches.placeholders[(n as SymbolNode).name].clone();
        } else {
          return n;
        }
      });
    }

    if (rule.repeat && res !== node) {
      res = applyRuleNode(res, rule, context, mergedContext);
    }

    return res;
  }

  /**
   * Returns a simplified form of node, or the original node if no simplification was possible.
   *
   * Checks `rule.assuming` and computes `mergedContext` ONCE per rule application instead of
   * on every recursive AST node visit.
   */
  function applyRule(
    node: MathNode,
    rule: CanonicalRule,
    context: SimplifyContext | undefined
  ): MathNode {
    if (rule.assuming) {
      for (const symbol in rule.assuming) {
        for (const property in rule.assuming[symbol]) {
          if (hasProperty(symbol, property, context) !== rule.assuming[symbol][property]) {
            return node;
          }
        }
      }
    }
    const mergedContext = rule.imposeContext ? mergeContext(rule.imposeContext, context) : context;
    return applyRuleNode(node, rule, context, mergedContext);
  }

  return applyRule;
}
