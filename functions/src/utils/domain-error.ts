import { DomainError } from '@danielsimonjr/mathts-core/internal';

/**
 * Build the `DomainError` of a function whose message is `<fn>: <domain>`, such
 * as `normalDist: sigma must be positive`. The error carries `fn` and `domain`
 * as fields, and the code `DOMAIN_ERROR`.
 *
 * @param fn - The function whose domain was left.
 * @param domain - The description of the domain.
 * @returns The error to throw.
 */
export function prefixedDomainError(fn: string, domain: string): DomainError {
  return new DomainError({ fn, domain, message: `${fn}: ${domain}` });
}
