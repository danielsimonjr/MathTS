import { Fraction } from '@danielsimonjr/mathts-core';

/** JSON-safe certificate data. Strings beginning with ~ carry a tag or an escape. */
export type EncodedValue =
  null | boolean | number | string | EncodedValue[] | { [key: string]: EncodedValue };

/** Version 1 stores the call, never an independently editable Lean statement or proof. */
export interface LeanCertificate {
  version: 1;
  kind: string;
  call: { fn: string; args: EncodedValue[]; result: EncodedValue };
  witness: Record<string, string>;
  data?: EncodedValue;
}

function record(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
  );
}

function integer(value: unknown): bigint {
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  if (typeof value !== 'string' || value.length > 4096 || !/^-?(0|[1-9]\d*)$/.test(value))
    throw new TypeError('Expected an exact integer');
  return BigInt(value);
}

function fractionTag(f: Fraction): string {
  return '~fraction:' + integer(String(f.numerator)) + '/' + integer(String(f.denominator));
}

function decodeString(text: string): string | bigint | Fraction | number {
  if (!text.startsWith('~')) return text;
  if (text.startsWith('~~')) return text.slice(1);
  if (text === '~NaN') return NaN;
  if (text === '~Infinity') return Infinity;
  if (text === '~-Infinity') return -Infinity;
  if (text === '~-0') return -0;
  if (text.startsWith('~bigint:')) return integer(text.slice(8));
  if (text.startsWith('~fraction:')) {
    const parts = text.slice(10).split('/');
    if (parts.length === 2) return new Fraction(integer(parts[0]), integer(parts[1]));
  }
  throw new TypeError('Unknown certificate tag');
}

function transform(input: unknown, encode: boolean): unknown {
  let remaining = 10000;
  function visit(value: unknown, depth: number): unknown {
    if (--remaining < 0 || depth > 64) throw new RangeError('Certificate size limit');
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'number') {
      if (Number.isFinite(value) && !Object.is(value, -0)) return value;
      if (encode) return Object.is(value, -0) ? '~-0' : '~' + value;
    }
    if (typeof value === 'string') {
      if (!encode) return decodeString(value);
      return value.startsWith('~') ? '~' + value : value;
    }
    if (encode && typeof value === 'bigint') return '~bigint:' + integer(String(value));
    if (encode && value instanceof Fraction) return fractionTag(value);
    if (Array.isArray(value)) {
      if (value.length > remaining) throw new RangeError('Certificate size limit');
      return Array.from(value, (item) => visit(item, depth + 1));
    }
    if (record(value)) {
      if (value.mathts === 'Fraction' || value.mathjs === 'Fraction') {
        if (!encode || Object.keys(value).length !== 3)
          throw new TypeError('Invalid Fraction encoding');
        return fractionTag(new Fraction(integer(value.n), integer(value.d)));
      }
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, visit(item, depth + 1)])
      );
    }
    throw new TypeError('Invalid certificate value');
  }
  return visit(input, 0);
}

/** Convert exact scalars, including Fraction.toJSON() records, before JSON serialization. */
export function encodeValue(input: unknown): EncodedValue {
  return transform(input, true) as EncodedValue;
}

/** Restore tagged scalars recursively. Invalid tags fail closed. */
export function decodeValue(value: EncodedValue): unknown {
  return transform(value, false);
}

function validated(value: unknown): EncodedValue {
  transform(value, false);
  return value as EncodedValue;
}

/** Validate parsed JSON before selecting a trusted template for the kind and function. */
export function readCertificate(input: unknown): LeanCertificate {
  if (
    !record(input) ||
    input.version !== 1 ||
    typeof input.kind !== 'string' ||
    !input.kind ||
    !record(input.call) ||
    typeof input.call.fn !== 'string' ||
    !input.call.fn ||
    !Array.isArray(input.call.args) ||
    !Object.hasOwn(input.call, 'result') ||
    Object.keys(input).some((k) => !['version', 'kind', 'call', 'witness', 'data'].includes(k)) ||
    Object.keys(input.call).some((k) => !['fn', 'args', 'result'].includes(k)) ||
    !record(input.witness) ||
    Object.values(input.witness).some((x) => typeof x !== 'string')
  )
    throw new TypeError('Invalid certificate envelope');
  const args: unknown[] = input.call.args;
  transform(args, false);
  return {
    version: 1,
    kind: input.kind,
    call: {
      fn: input.call.fn,
      args: args as EncodedValue[],
      result: validated(input.call.result),
    },
    witness: input.witness as Record<string, string>,
    ...(Object.hasOwn(input, 'data') ? { data: validated(input.data) } : {}),
  };
}
