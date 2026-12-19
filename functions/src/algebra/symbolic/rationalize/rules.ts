import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';

/** Named sets of rewrite rules (each a list of typed functions and rule objects) */
type RuleSet = Record<string, unknown[]>;
// ---------------------------------------------------------------------------------------
/**
 * Return a rule set to rationalize an polynomial expression in rationalize
 *
 * Syntax:
 *
 *     rulesRationalize()
 *
 * @return {array}        rule set to rationalize an polynomial expression
 */
export function rulesRationalize(
  simplifyCore: TypedFunction,
  simplifyConstant: TypedFunction
): RuleSet {
  const oldRules = [
    simplifyCore, // sCore
    { l: 'n+n', r: '2*n' },
    { l: 'n+-n', r: '0' },
    simplifyConstant, // sConstant
    { l: 'n*(n1^-1)', r: 'n/n1' },
    { l: 'n*n1^-n2', r: 'n/n1^n2' },
    { l: 'n1^-1', r: '1/n1' },
    { l: 'n*(n1/n2)', r: '(n*n1)/n2' },
    { l: '1*n', r: 'n' },
  ];

  const rulesFirst = [
    { l: '(-n1)/(-n2)', r: 'n1/n2' }, // Unary division
    { l: '(-n1)*(-n2)', r: 'n1*n2' }, // Unary multiplication
    { l: 'n1--n2', r: 'n1+n2' }, // '--' elimination
    { l: 'n1-n2', r: 'n1+(-n2)' }, // Subtraction turn into add with unary minus
    { l: '(n1+n2)*n3', r: '(n1*n3 + n2*n3)' }, // Distributive 1
    { l: 'n1*(n2+n3)', r: '(n1*n2+n1*n3)' }, // Distributive 2
    { l: 'c1*n + c2*n', r: '(c1+c2)*n' }, // Joining constants
    { l: 'c1*n + n', r: '(c1+1)*n' }, // Joining constants
    { l: 'c1*n - c2*n', r: '(c1-c2)*n' }, // Joining constants
    { l: 'c1*n - n', r: '(c1-1)*n' }, // Joining constants
    { l: 'v/c', r: '(1/c)*v' }, // variable/constant (new!)
    { l: 'v/-c', r: '-(1/c)*v' }, // variable/constant (new!)
    { l: '-v*-c', r: 'c*v' }, // Inversion constant and variable 1
    { l: '-v*c', r: '-c*v' }, // Inversion constant and variable 2
    { l: 'v*-c', r: '-c*v' }, // Inversion constant and variable 3
    { l: 'v*c', r: 'c*v' }, // Inversion constant and variable 4
    { l: '-(-n1*n2)', r: '(n1*n2)' }, // Unary propagation
    { l: '-(n1*n2)', r: '(-n1*n2)' }, // Unary propagation
    { l: '-(-n1+n2)', r: '(n1-n2)' }, // Unary propagation
    { l: '-(n1+n2)', r: '(-n1-n2)' }, // Unary propagation
    { l: '(n1^n2)^n3', r: '(n1^(n2*n3))' }, // Power to Power
    { l: '-(-n1/n2)', r: '(n1/n2)' }, // Division and Unary
    { l: '-(n1/n2)', r: '(-n1/n2)' },
  ]; // Division and Unary

  const rulesDistrDiv = [
    { l: '(n1/n2 + n3/n4)', r: '((n1*n4 + n3*n2)/(n2*n4))' }, // Sum of fractions
    { l: '(n1/n2 + n3)', r: '((n1 + n3*n2)/n2)' }, // Sum fraction with number 1
    { l: '(n1 + n2/n3)', r: '((n1*n3 + n2)/n3)' },
  ]; // Sum fraction with number 1

  const rulesSucDiv = [
    { l: '(n1/(n2/n3))', r: '((n1*n3)/n2)' }, // Division simplification
    { l: '(n1/n2/n3)', r: '(n1/(n2*n3))' },
  ];

  const setRules = {} as RuleSet; // rules set in 4 steps.

  // All rules => infinite loop
  // setRules.allRules =oldRules.concat(rulesFirst,rulesDistrDiv,rulesSucDiv)

  setRules.firstRules = oldRules.concat(rulesFirst, rulesSucDiv); // First rule set
  setRules.distrDivRules = rulesDistrDiv; // Just distr. div. rules
  setRules.sucDivRules = rulesSucDiv; // Jus succ. div. rules
  setRules.firstRulesAgain = oldRules.concat(rulesFirst); // Last rules set without succ. div.

  // Division simplification

  // Second rule set.
  // There is no aggregate expression with parentesis, but the only variable can be scattered.
  setRules.finalRules = [
    simplifyCore, // simplify.rules[0]
    { l: 'n*-n', r: '-n^2' }, // Joining multiply with power 1
    { l: 'n*n', r: 'n^2' }, // Joining multiply with power 2
    simplifyConstant, // simplify.rules[14] old 3rd index in oldRules
    { l: 'n*-n^n1', r: '-n^(n1+1)' }, // Joining multiply with power 3
    { l: 'n*n^n1', r: 'n^(n1+1)' }, // Joining multiply with power 4
    { l: 'n^n1*-n^n2', r: '-n^(n1+n2)' }, // Joining multiply with power 5
    { l: 'n^n1*n^n2', r: 'n^(n1+n2)' }, // Joining multiply with power 6
    { l: 'n^n1*-n', r: '-n^(n1+1)' }, // Joining multiply with power 7
    { l: 'n^n1*n', r: 'n^(n1+1)' }, // Joining multiply with power 8
    { l: 'n^n1/-n', r: '-n^(n1-1)' }, // Joining multiply with power 8
    { l: 'n^n1/n', r: 'n^(n1-1)' }, // Joining division with power 1
    { l: 'n/-n^n1', r: '-n^(1-n1)' }, // Joining division with power 2
    { l: 'n/n^n1', r: 'n^(1-n1)' }, // Joining division with power 3
    { l: 'n^n1/-n^n2', r: 'n^(n1-n2)' }, // Joining division with power 4
    { l: 'n^n1/n^n2', r: 'n^(n1-n2)' }, // Joining division with power 5
    { l: 'n1+(-n2*n3)', r: 'n1-n2*n3' }, // Solving useless parenthesis 1
    { l: 'v*(-c)', r: '-c*v' }, // Solving useless unary 2
    { l: 'n1+-n2', r: 'n1-n2' }, // Solving +- together (new!)
    { l: 'v*c', r: 'c*v' }, // inversion constant with variable
    { l: '(n1^n2)^n3', r: '(n1^(n2*n3))' }, // Power to Power
  ];
  return setRules;
} // End rulesRationalize
