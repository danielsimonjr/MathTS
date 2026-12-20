import type { createParse } from '@danielsimonjr/mathts-expression';
import { withCompatErrors } from '../errors/error-mapping.js';

type ParseTyped = (
  name: string,
  signatures: Record<string, (...args: never[]) => unknown>
) => ReturnType<typeof createParse>;

/** Translate parser errors before typed dispatch exposes the individual signature bodies. */
export function withParseSignatureErrors(typed: ParseTyped): ParseTyped {
  return (name, signatures) => {
    for (const [key, handler] of Object.entries(signatures)) {
      signatures[key] = withCompatErrors(handler);
    }
    return typed(name, signatures);
  };
}
