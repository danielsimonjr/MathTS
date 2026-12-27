/**
 * Negated domain membership (Wolfram `NotElement`, #1664).
 *
 * @packageDocumentation
 */

import { SymExpr } from '../symbolic-toolbox/sym-core.js';
import { inDomain, type DomainName, type DomainValue, type SymbolicDomain } from './domains.js';

/**
 * Test, or state, that a value is not in a mathematical domain (Wolfram `NotElement`): the
 * negation of {@link inDomain}.
 *
 * @param value - Number or symbolic expression
 * @param domain - Domain object or domain name, for example `'Integers'`
 * @returns A boolean when membership can be decided, else the condition
 *   `not (in(value, domain))` as a {@link SymExpr}
 * @throws TypeError when `domain` is unknown or `value` has an invalid type
 * @example
 * ```typescript
 * notElement(1.5, 'Integers'); // true
 * notElement('sqrt(2)', 'Rationals'); // true
 * ```
 */
export function notElement(
  value: DomainValue,
  domain: SymbolicDomain | DomainName
): boolean | SymExpr {
  const member = inDomain(value, domain);
  return typeof member === 'boolean' ? !member : new SymExpr(`not (${member.expr})`);
}
