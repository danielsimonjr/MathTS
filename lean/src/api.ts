import { casExpand, casFactor, parse } from '@danielsimonjr/mathts-functions';
import { toLeanIdentity } from './write/identity.js';
import {
  parseLeanExtraction,
  renderLeanStatement,
  translateLeanDefinitions,
  type LeanSource,
} from './read/index.js';

/** Generate a rational polynomial identity proposal. This does not prove irreducibility. */
export function leanCertificate(operation: 'factor' | 'expand', input: string) {
  if (operation !== 'factor' && operation !== 'expand')
    throw new TypeError('Unsupported certificate operation');
  if (typeof input !== 'string' || input.length > 4096)
    throw new RangeError('Expected a polynomial of at most 4096 characters');
  const left = parse(input);
  // Reject non-arithmetic input before invoking the symbolic routines.
  toLeanIdentity({ left, right: left });
  const result = operation === 'factor' ? casFactor(input) : casExpand(input);
  return { operation, input, result, ...toLeanIdentity({ left, right: parse(result) }) };
}

/** Validate a JSON extraction once. Code generation requires explicit source attribution. */
export function readLean(json: string, provenance?: LeanSource) {
  const lib = parseLeanExtraction(json);
  function find(name: string) {
    const d = lib.declarations.find((x) => x.name === name);
    if (!d) throw new RangeError('Unknown Lean declaration');
    return d;
  }
  return {
    names: lib.declarations.map((d) => d.name),
    toText(name: string) {
      return renderLeanStatement(find(name)).statement;
    },
    toTypeScript(name: string) {
      if (!provenance) throw new TypeError('Translation requires repository, commit and license');
      return translateLeanDefinitions(
        JSON.stringify({ ...lib, declarations: [find(name)] }),
        provenance
      ).source;
    },
  };
}
