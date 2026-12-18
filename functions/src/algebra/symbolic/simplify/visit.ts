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
    context: SimplifyContext | undefined
  ): MathNode[] | undefined {
    let resNodes = nodes;
    if (nodes) {
      // Reassign from the narrowed `nodes` so `resNodes` is known non-undefined.
      resNodes = nodes;
      for (let i = 0; i < nodes.length; ++i) {
        const newNode = applyRule(nodes[i], rule, context);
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

  /**
   * Returns a simplfied form of node, or the original node if no simplification was possible.
   *
   * @param  {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} node
   * @param  {Object | Function} rule
   * @param  {Object} context -- information about assumed properties of operators
   * @return {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} The simplified form of `expr`, or the original node if no simplification was possible.
   */
  function applyRule(
    node: MathNode,
    rule: CanonicalRule,
    context: SimplifyContext | undefined
  ): MathNode {
    //    console.log('Entering applyRule("', rule.l.toString({parenthesis:'all'}), '->', rule.r.toString({parenthesis:'all'}), '",', node.toString({parenthesis:'all'}),')')

    // check that the assumptions for this rule are satisfied by the current
    // context:
    if (rule.assuming) {
      for (const symbol in rule.assuming) {
        for (const property in rule.assuming[symbol]) {
          if (hasProperty(symbol, property, context) !== rule.assuming[symbol][property]) {
            return node;
          }
        }
      }
    }

    const mergedContext = mergeContext(rule.imposeContext, context);

    // Do not clone node unless we find a match
    let res = node;

    // First replace our child nodes with their simplified versions
    // If a child could not be simplified, applying the rule to it
    // will have no effect since the node is returned unchanged
    if (isOperatorNode(res) || isFunctionNode(res)) {
      const newArgs = mapRule((res as NodeLike).args, rule, context);
      if (newArgs !== (res as NodeLike).args) {
        res = res.clone();
        (res as NodeLike).args = newArgs!;
      }
    } else if (isParenthesisNode(res)) {
      if ((res as ParenthesisNode).content) {
        const newContent = applyRule((res as ParenthesisNode).content, rule, context);
        if (newContent !== (res as ParenthesisNode).content) {
          res = new ParenthesisNode(newContent);
        }
      }
    } else if (isArrayNode(res)) {
      const newItems = mapRule((res as ArrayNode).items, rule, context);
      if (newItems !== (res as ArrayNode).items) {
        res = new ArrayNode(newItems!);
      }
    } else if (isAccessorNode(res)) {
      let newObj = (res as AccessorNode).object;
      if ((res as AccessorNode).object) {
        newObj = applyRule((res as AccessorNode).object, rule, context);
      }
      let newIndex = (res as AccessorNode).index;
      if ((res as AccessorNode).index) {
        newIndex = applyRule((res as AccessorNode).index, rule, context) as IndexNode;
      }
      if (newObj !== (res as AccessorNode).object || newIndex !== (res as AccessorNode).index) {
        res = new AccessorNode(newObj, newIndex);
      }
    } else if (isIndexNode(res)) {
      const newDims = mapRule((res as IndexNode).dimensions, rule, context);
      if (newDims !== (res as IndexNode).dimensions) {
        res = new IndexNode(newDims!) as MathNode;
      }
    } else if (isObjectNode(res)) {
      let changed = false;
      const newProps: Record<string, MathNode> = {};
      for (const prop in (res as ObjectNode).properties) {
        newProps[prop] = applyRule((res as ObjectNode).properties[prop], rule, context);
        if (newProps[prop] !== (res as ObjectNode).properties[prop]) {
          changed = true;
        }
      }
      if (changed) {
        res = new ObjectNode(newProps);
      }
    }

    // Try to match a rule against this node
    let repl = rule.r;
    let matches = _ruleMatch(rule.l, res, mergedContext)[0];

    // If the rule is associative operator, we can try matching it while allowing additional terms.
    // This allows us to match rules like 'n+n' to the expression '(1+x)+x' or even 'x+1+x' if the operator is commutative.
    if (!matches && rule.expanded) {
      repl = rule.expanded.r;
      matches = _ruleMatch(rule.expanded.l, res, mergedContext)[0];
    }
    // Additional, non-commutative context expansion-rules
    if (!matches && rule.expandedNC1) {
      repl = rule.expandedNC1.r;
      matches = _ruleMatch(rule.expandedNC1.l, res, mergedContext)[0];
      if (!matches) {
        // Existence of NC1 implies NC2 (both are assigned together in the
        // non-commutative branch of _canonicalizeRule), so NC2 is defined here.
        repl = rule.expandedNC2!.r;
        matches = _ruleMatch(rule.expandedNC2!.l, res, mergedContext)[0];
      }
    }

    if (matches) {
      // const before = res.toString({parenthesis: 'all'})

      // Create a new node by cloning the rhs of the matched rule
      // we keep any implicit multiplication state if relevant
      const implicit = (res as NodeLike).implicit;
      res = repl.clone();
      if (implicit && 'implicit' in repl) {
        (res as NodeLike).implicit = true;
      }

      // Replace placeholders with their respective nodes without traversing deeper into the replaced nodes
      res = res.transform(function (node: MathNode): MathNode {
        if (
          (node as SymbolNode).isSymbolNode &&
          hasOwnProperty(matches.placeholders, (node as SymbolNode).name)
        ) {
          return matches.placeholders[(node as SymbolNode).name].clone();
        } else {
          return node;
        }
      });

      // const after = res.toString({parenthesis: 'all'})
      // console.log('Simplified ' + before + ' to ' + after)
    }

    if (rule.repeat && res !== node) {
      res = applyRule(res, rule, context);
    }

    return res;
  }

  return applyRule;
}
