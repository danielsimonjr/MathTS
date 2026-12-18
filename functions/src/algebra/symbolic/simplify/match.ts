import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import {
  isConstantNode,
  isVariableNode,
  isNumericNode,
  isConstantExpression,
} from '../simplify-wildcards.js';
import type { createUtil } from '../simplifyUtil.js';
import type { MathNode, SymbolNode, ConstantNode, OperatorNode } from '../node-types.js';
import type {
  NodeLike,
  SimplifyDependencies,
  RewriteContext as SimplifyContext,
  MatchResult,
} from './types.js';
import { isOperatorNode, isFunctionNode, isSymbolNode, isConstantAstNode } from './guards.js';

/** Match rule patterns and merge compatible placeholder bindings. */
export function createMatcher(
  equal: SimplifyDependencies['equal'],
  replacer: SimplifyDependencies['replacer'],
  createMakeNodeFunction: ReturnType<typeof createUtil>['createMakeNodeFunction'],
  isAssociative: ReturnType<typeof createUtil>['isAssociative'],
  isCommutative: ReturnType<typeof createUtil>['isCommutative'],
  SUPPORTED_CONSTANTS: Record<string, boolean>
) {
  /**
   * Get (binary) combinations of a flattened binary node
   * e.g. +(node1, node2, node3) -> [
   *        +(node1,  +(node2, node3)),
   *        +(node2,  +(node1, node3)),
   *        +(node3,  +(node1, node2))]
   *
   */
  function getSplits(node: OperatorNode, context: SimplifyContext | undefined): MathNode[] {
    const res: MathNode[] = [];
    let right: MathNode;
    let rightArgs: MathNode[];
    const makeNode = createMakeNodeFunction(node);
    if (isCommutative(node, context)) {
      for (let i = 0; i < node.args.length; i++) {
        rightArgs = node.args.slice(0);
        rightArgs.splice(i, 1);
        right = rightArgs.length === 1 ? rightArgs[0] : makeNode(rightArgs);
        res.push(makeNode([node.args[i], right]));
      }
    } else {
      // Keep order, but try all parenthesizations
      for (let i = 1; i < node.args.length; i++) {
        let left = node.args[0];
        if (i > 1) {
          left = makeNode(node.args.slice(0, i));
        }
        rightArgs = node.args.slice(i);
        right = rightArgs.length === 1 ? rightArgs[0] : makeNode(rightArgs);
        res.push(makeNode([left, right]));
      }
    }
    return res;
  }

  /**
   * Returns the set union of two match-placeholders or null if there is a conflict.
   */
  function mergeMatch(match1: MatchResult, match2: MatchResult): MatchResult | null {
    const res: MatchResult = { placeholders: {} };

    // Some matches may not have placeholders; this is OK
    if (!match1.placeholders && !match2.placeholders) {
      return res;
    } else if (!match1.placeholders) {
      return match2;
    } else if (!match2.placeholders) {
      return match1;
    }

    // Placeholders with the same key must match exactly
    for (const key in match1.placeholders) {
      if (hasOwnProperty(match1.placeholders, key)) {
        res.placeholders[key] = match1.placeholders[key];

        if (hasOwnProperty(match2.placeholders, key)) {
          if (!_exactMatch(match1.placeholders[key], match2.placeholders[key])) {
            return null;
          }
        }
      }
    }

    for (const key in match2.placeholders) {
      if (hasOwnProperty(match2.placeholders, key)) {
        res.placeholders[key] = match2.placeholders[key];
      }
    }

    return res;
  }

  /**
   * Combine two lists of matches by applying mergeMatch to the cartesian product of two lists of matches.
   * Each list represents matches found in one child of a node.
   */
  function combineChildMatches(list1: MatchResult[], list2: MatchResult[]): MatchResult[] {
    const res: MatchResult[] = [];

    if (list1.length === 0 || list2.length === 0) {
      return res;
    }

    let merged: MatchResult | null;
    for (let i1 = 0; i1 < list1.length; i1++) {
      for (let i2 = 0; i2 < list2.length; i2++) {
        merged = mergeMatch(list1[i1], list2[i2]);
        if (merged) {
          res.push(merged);
        }
      }
    }
    return res;
  }

  /**
   * Combine multiple lists of matches by applying mergeMatch to the cartesian product of two lists of matches.
   * Each list represents matches found in one child of a node.
   * Returns a list of unique matches.
   */
  function mergeChildMatches(childMatches: MatchResult[][]): MatchResult[] {
    if (childMatches.length === 0) {
      return [];
    }

    const sets = childMatches.reduce(combineChildMatches);
    const uniqueSets: MatchResult[] = [];
    const unique = new Set<string>();
    // Two sets are the same match when their JSON text is equal. The sets are combinations of
    // the child matches, so one node is a placeholder of many sets: its text is written once
    // per call. The text of a set joins the names and the texts of its placeholders in order,
    // which separates exactly the sets that the JSON text of the whole set separates.
    const textOfNode = new Map<MathNode, string>();
    for (let i = 0; i < sets.length; i++) {
      const placeholders = sets[i].placeholders;
      let s = '';
      for (const key of Object.keys(placeholders)) {
        const node = placeholders[key];
        let text = textOfNode.get(node);
        if (text === undefined) {
          text = JSON.stringify(node, replacer);
          textOfNode.set(node, text);
        }
        s += `${JSON.stringify(key)}:${text},`;
      }
      if (!unique.has(s)) {
        unique.add(s);
        uniqueSets.push(sets[i]);
      }
    }
    return uniqueSets;
  }

  /**
   * Determines whether node matches rule.
   *
   * @param {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} rule
   * @param {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} node
   * @param {Object} context -- provides assumed properties of operators
   * @param {Boolean} isSplit -- whether we are in process of splitting an
   *                    n-ary operator node into possible binary combinations.
   *                    Defaults to false.
   * @return {Object} Information about the match, if it exists.
   */
  function _ruleMatch(
    rule: MathNode,
    node: MathNode,
    context: SimplifyContext | undefined,
    isSplit?: boolean
  ): MatchResult[] {
    //    console.log('Entering _ruleMatch(' + JSON.stringify(rule) + ', ' + JSON.stringify(node) + ')')
    //    console.log('rule = ' + rule)
    //    console.log('node = ' + node)

    //    console.log('Entering _ruleMatch(', rule.toString({parenthesis:'all'}), ', ', node.toString({parenthesis:'all'}), ', ', context, ')')
    let res: MatchResult[] = [{ placeholders: {} }];

    if (
      (isOperatorNode(rule) && isOperatorNode(node)) ||
      (isFunctionNode(rule) && isFunctionNode(node))
    ) {
      // If the rule is an OperatorNode or a FunctionNode, then node must match exactly
      if (isOperatorNode(rule)) {
        if (
          (rule as NodeLike).op !== (node as OperatorNode).op ||
          (rule as NodeLike).fn !== (node as OperatorNode).fn
        ) {
          return [];
        }
      } else if (isFunctionNode(rule)) {
        if ((rule as unknown as NodeLike).name !== (node as unknown as NodeLike).name) {
          return [];
        }
      }

      // rule and node match. Search the children of rule and node.
      if (
        ((node as NodeLike).args.length === 1 && (rule as NodeLike).args.length === 1) ||
        (!isAssociative(node, context) &&
          (node as NodeLike).args.length === (rule as NodeLike).args.length) ||
        isSplit
      ) {
        // Expect non-associative operators to match exactly,
        // except in any order if operator is commutative
        let childMatches: MatchResult[][] = [];
        for (let i = 0; i < (rule as NodeLike).args.length; i++) {
          const childMatch = _ruleMatch(
            (rule as NodeLike).args[i],
            (node as NodeLike).args[i],
            context
          );
          if (childMatch.length === 0) {
            // Child did not match, so stop searching immediately
            break;
          }
          // The child matched, so add the information returned from the child to our result
          childMatches.push(childMatch);
        }
        if (childMatches.length !== (rule as NodeLike).args.length) {
          if (
            !isCommutative(node, context) || // exact match in order needed
            (rule as NodeLike).args.length === 1
          ) {
            // nothing to commute
            return [];
          }
          if ((rule as NodeLike).args.length > 2) {
            /* Need to generate all permutations and try them.
             * It's a bit complicated, and unlikely to come up since there
             * are very few ternary or higher operators. So punt for now.
             */
            throw new Error(
              'permuting >2 commutative non-associative rule arguments not yet implemented'
            );
          }
          /* Exactly two arguments, try them reversed */
          const leftMatch = _ruleMatch(
            (rule as NodeLike).args[0],
            (node as NodeLike).args[1],
            context
          );
          if (leftMatch.length === 0) {
            return [];
          }
          const rightMatch = _ruleMatch(
            (rule as NodeLike).args[1],
            (node as NodeLike).args[0],
            context
          );
          if (rightMatch.length === 0) {
            return [];
          }
          childMatches = [leftMatch, rightMatch];
        }
        res = mergeChildMatches(childMatches);
      } else if ((node as NodeLike).args.length >= 2 && (rule as NodeLike).args.length === 2) {
        // node is flattened, rule is not
        // Associative operators/functions can be split in different ways so we check if the rule
        // matches for each of them and return their union.
        const splits = getSplits(node as OperatorNode, context);
        let splitMatches: MatchResult[] = [];
        for (let i = 0; i < splits.length; i++) {
          const matchSet = _ruleMatch(rule, splits[i], context, true); // recursing at the same tree depth here
          splitMatches = splitMatches.concat(matchSet);
        }
        return splitMatches;
      } else if ((rule as NodeLike).args.length > 2) {
        throw Error('Unexpected non-binary associative function: ' + rule.toString());
      } else {
        // Incorrect number of arguments in rule and node, so no match
        return [];
      }
    } else if (isSymbolNode(rule)) {
      // If the rule is a SymbolNode, then it carries a special meaning
      // according to the first one or two characters of the symbol node name.
      // These meanings are expalined in the documentation for simplify()
      if ((rule as SymbolNode).name.length === 0) {
        throw new Error('Symbol in rule has 0 length...!?');
      }
      if (SUPPORTED_CONSTANTS[(rule as SymbolNode).name]) {
        // built-in constant must match exactly
        if ((rule as SymbolNode).name !== (node as SymbolNode).name) {
          return [];
        }
      } else {
        // wildcards are composed of up to two alphabetic or underscore characters
        switch (
          (rule as SymbolNode).name[1] >= 'a' && (rule as SymbolNode).name[1] <= 'z'
            ? (rule as SymbolNode).name.substring(0, 2)
            : (rule as SymbolNode).name[0]
        ) {
          case 'n':
          case '_p':
            // rule matches _anything_, so assign this node to the rule.name placeholder
            // Assign node to the rule.name placeholder.
            // Our parent will check for matches among placeholders.
            res[0].placeholders[(rule as SymbolNode).name] = node;
            break;
          case 'c':
          case 'cl':
            // rule matches a ConstantNode
            if (isConstantNode(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 'v':
            // rule matches anything other than a ConstantNode
            if (!isConstantNode(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 'vl':
            // rule matches VariableNode
            if (isVariableNode(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 'cd':
            // rule matches a ConstantNode or unaryMinus-wrapped ConstantNode
            if (isNumericNode(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 'vd':
            // rule matches anything other than a ConstantNode or unaryMinus-wrapped ConstantNode
            if (!isNumericNode(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 'ce':
            // rule matches expressions that have a constant value
            if (isConstantExpression(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          case 've':
            // rule matches expressions that do not have a constant value
            if (!isConstantExpression(node)) {
              res[0].placeholders[(rule as SymbolNode).name] = node;
            } else {
              // mis-match: rule does not encompass current node
              return [];
            }
            break;
          default:
            throw new Error('Invalid symbol in rule: ' + (rule as SymbolNode).name);
        }
      }
    } else if (isConstantAstNode(rule)) {
      // Literal constant must match exactly. A fraction.js value and the number
      // it prints as compare unequal when the rule was parsed under Fraction.
      const ruleValue = (rule as ConstantNode).value;
      const nodeValue = (node as ConstantNode).value;
      if (!equal(ruleValue, nodeValue) && Number(ruleValue) !== Number(nodeValue)) {
        return [];
      }
    } else {
      // Some other node was encountered which we aren't prepared for, so no match
      return [];
    }

    // It's a match!

    // console.log('_ruleMatch(' + rule.toString() + ', ' + node.toString() + ') found a match')
    return res;
  }

  /**
   * Determines whether p and q (and all their children nodes) are identical.
   *
   * @param {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} p
   * @param {ConstantNode | SymbolNode | ParenthesisNode | FunctionNode | OperatorNode} q
   * @return {Object} Information about the match, if it exists.
   */
  function _exactMatch(p: MathNode, q: MathNode): boolean {
    if (isConstantAstNode(p) && isConstantAstNode(q)) {
      if (!equal((p as ConstantNode).value, (q as ConstantNode).value)) {
        return false;
      }
    } else if (isSymbolNode(p) && isSymbolNode(q)) {
      if ((p as SymbolNode).name !== (q as SymbolNode).name) {
        return false;
      }
    } else if (
      (isOperatorNode(p) && isOperatorNode(q)) ||
      (isFunctionNode(p) && isFunctionNode(q))
    ) {
      if (isOperatorNode(p)) {
        if (
          (p as OperatorNode).op !== (q as OperatorNode).op ||
          (p as OperatorNode).fn !== (q as OperatorNode).fn
        ) {
          return false;
        }
      } else if (isFunctionNode(p)) {
        if ((p as unknown as NodeLike).name !== (q as unknown as NodeLike).name) {
          return false;
        }
      }

      if ((p as NodeLike).args.length !== (q as NodeLike).args.length) {
        return false;
      }

      for (let i = 0; i < (p as NodeLike).args.length; i++) {
        if (!_exactMatch((p as NodeLike).args[i], (q as NodeLike).args[i])) {
          return false;
        }
      }
    } else {
      return false;
    }

    return true;
  }

  return _ruleMatch;
}
