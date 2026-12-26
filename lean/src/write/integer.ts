import { decodeValue, encodeValue, readCertificate, type LeanCertificate } from './certificate.js';

type IntegerFunction =
  | 'SmithDecomposition'
  | 'HermiteDecomposition'
  | 'smithNormalForm'
  | 'xgcd'
  | 'factorInteger'
  | 'isPrime';
type Matrix = bigint[][];

function fields(value: unknown, keys: string[]): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(value, k))
  )
    throw new TypeError('Unexpected integer certificate fields');
  return value as Record<string, unknown>;
}

function integer(x: unknown): bigint {
  if (typeof x === 'number' && Number.isSafeInteger(x)) return BigInt(x);
  if (typeof x === 'bigint' && x.toString(2).replace('-', '').length <= 256) return x;
  throw new RangeError('Expected a safe integer or a bigint with at most 256 bits');
}
function vector(value: unknown): bigint[] {
  if (!Array.isArray(value) || value.length > 4)
    throw new TypeError('Expected up to four integers');
  return Array.from(value, integer);
}
function matrix(value: unknown): Matrix {
  if (!Array.isArray(value) || value.length > 4) throw new TypeError('Expected up to four rows');
  const a = Array.from(value, vector);
  if (a.some((row) => row.length !== a[0].length)) throw new TypeError('Ragged matrix');
  return a;
}

function minor(a: Matrix, i: number, j: number): Matrix {
  return a.filter((_, k) => k !== i).map((row) => row.filter((_, k) => k !== j));
}
function det(a: Matrix): bigint {
  if (!a.length) return 1n;
  return a[0].reduce((s, x, j) => s + (j % 2 ? -x : x) * det(minor(a, 0, j)), 0n);
}

// Small matrices only. Lean checks both products independently of this construction.
function inverse(value: unknown) {
  const a = matrix(value);
  if (a.some((row) => row.length !== a.length)) throw new TypeError('Expected square matrix');
  const d = det(a);
  if (d !== 1n && d !== -1n) throw new RangeError('Expected unimodular matrix');
  return a.map((row, i) => row.map((_, j) => ((i + j) % 2 ? -d : d) * det(minor(a, j, i))));
}

/**
 * Bind an exact call to its witnesses. Supply the matching decomposition for the
 * Smith wrapper, or a proper divisor for a negative primality result above one.
 */
export function integerCertificate(
  fn: IntegerFunction,
  args: readonly unknown[],
  result: unknown,
  evidence?: unknown
): LeanCertificate {
  let data: unknown = {};
  if (fn === 'isPrime' && result === false && integer(args[0]) >= 2n) {
    data = { divisor: integer(evidence) };
  } else if (fn === 'HermiteDecomposition') {
    const { U } = fields(result, ['U', 'R']);
    data = { ui: inverse(U) };
  } else if (fn === 'SmithDecomposition' || fn === 'smithNormalForm') {
    const { U, S, V } = fields(fn === 'SmithDecomposition' ? result : evidence, ['U', 'S', 'V']);
    data = { ui: inverse(U), vi: inverse(V), ...(fn === 'smithNormalForm' ? { U, S, V } : {}) };
  }
  const certificate: LeanCertificate = {
    version: 1,
    kind: 'integer',
    call: { fn, args: args.map(encodeValue), result: encodeValue(result) },
    witness: {},
    data: encodeValue(data),
  };
  toLeanIntegerStatement(certificate);
  return certificate;
}

function rowText(row: bigint[]): string {
  return '[' + row.join(',') + ']';
}
function matrixText(value: unknown): string {
  return '[' + matrix(value).map(rowText).join(',') + ']';
}

// The kernel inspects at most 361 possible divisors per positive prime.
const primeLimit = 131071n;
function factorsText(value: unknown) {
  if (!Array.isArray(value) || !value.length || value.length > 32)
    throw new TypeError('Expected 1 to 32 factor pairs');
  let bits = 0;
  const pairs = Array.from(value, (pair) => {
    if (!Array.isArray(pair) || pair.length !== 2)
      throw new TypeError('Expected [prime, exponent]');
    const p = integer(pair[0]);
    const e = integer(pair[1]);
    if (p < -1n || p > primeLimit || e < 0n || e > 256n)
      throw new RangeError('Unsupported prime or exponent');
    bits += p.toString(2).length * Number(e);
    if (bits > 516) throw new RangeError('Factor list size limit');
    return '((' + p.toString() + '),' + e.toString() + ')';
  });
  return '[' + pairs.join(',') + ']';
}

/** Regenerate a kernel-computable statement from versioned data. No Lean text is accepted. */
export function toLeanIntegerStatement(raw: unknown): string {
  const { kind, call, witness, data } = readCertificate(raw);
  if (
    kind !== 'integer' ||
    data === undefined ||
    Object.keys(witness).length !== 0 ||
    call.args.length !== (call.fn === 'xgcd' ? 2 : 1)
  )
    throw new TypeError('Invalid integer certificate');
  const result = decodeValue(call.result);
  const extra = decodeValue(data);
  const statement = (op: string, args: string[]) =>
    ': MathTS.Cert.IntegerMatrix.' + op + ' ' + args.join(' ') + ' = true';
  if (call.fn === 'xgcd') {
    fields(extra, []);
    const values = vector(result);
    if (values.length !== 3) throw new TypeError('Expected gcd and two coefficients');
    return statement(
      'bezout',
      [...call.args.map((x) => integer(decodeValue(x))), ...values].map(
        (x) => '(' + x.toString() + ')'
      )
    );
  }
  if (call.fn === 'isPrime' || call.fn === 'factorInteger') {
    const n = integer(decodeValue(call.args[0]));
    const input = '(' + n.toString() + ')';
    if (call.fn === 'factorInteger') {
      fields(extra, []);
      return ': MathTS.Cert.Prime.factorization ' + input + ' ' + factorsText(result) + ' = true';
    }
    if (typeof result !== 'boolean') throw new TypeError('Expected boolean isPrime result');
    if (result && n > primeLimit) throw new RangeError('Unsupported prime size');
    const needDivisor = !result && n >= 2n;
    const data = fields(extra, needDivisor ? ['divisor'] : []);
    const d = needDivisor ? integer(data.divisor) : 0n;
    if (d < 0n) throw new RangeError('Expected a natural divisor');
    return (
      ': MathTS.Cert.Prime.answer ' + input + ' ' + String(result) + ' ' + d.toString() + ' = true'
    );
  }
  const a = matrixText(decodeValue(call.args[0]));
  if (call.fn === 'HermiteDecomposition') {
    const { U, R } = fields(result, ['U', 'R']);
    const { ui } = fields(extra, ['ui']);
    return statement('hermite', [a, ...[U, R, ui].map(matrixText)]);
  }
  if (call.fn === 'SmithDecomposition') {
    const { U, S, V } = fields(result, ['U', 'S', 'V']);
    const { ui, vi } = fields(extra, ['ui', 'vi']);
    return statement('smith', [a, ...[U, S, V, ui, vi].map(matrixText)]);
  }
  if (call.fn === 'smithNormalForm') {
    const { D, invariants } = fields(result, ['D', 'invariants']);
    const { U, S, V, ui, vi } = fields(extra, ['U', 'S', 'V', 'ui', 'vi']);
    return statement('normal', [
      a,
      ...[U, S, V, ui, vi, D].map(matrixText),
      rowText(vector(invariants)),
    ]);
  }
  throw new TypeError('Unsupported integer function');
}
