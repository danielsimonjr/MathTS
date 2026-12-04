import * as mathjs from 'mathjs';

interface ResolvedSignature {
  name: string;
  fn: unknown;
  implementation: unknown;
}

// typed.resolve inspects dispatch without calling the implementation. A conversion
// may have a different name than its destination. Credit a shared handler only
// when the resolver itself names the exact declared overload.
export function oracleSignature(fn: unknown, args: unknown[]): string | undefined {
  if (typeof fn !== 'function' || !('signatures' in fn)) return undefined;
  const typed = mathjs.typed as typeof mathjs.typed & {
    resolve(fn: unknown, args: unknown[]): ResolvedSignature | null;
  };
  const resolved = typed.resolve(fn, args);
  if (!resolved) return undefined;
  const matches = Object.entries(fn.signatures as Record<string, unknown>).filter(
    ([, handler]) => handler === resolved.fn || handler === resolved.implementation
  );
  if (matches.some(([key]) => key === resolved.name)) return resolved.name;
  return matches.length === 1 ? matches[0][0] : undefined;
}
