/**
 * Differential checks for core number types and compiled AssemblyScript.
 * The executable is built separately from lean/tools/Oracle.lean.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import * as kernels from '@danielsimonjr/mathts-wasm';

const buffer = new DataView(new ArrayBuffer(8));
const version = 'mathts-f64-v1';

/** Preserve the sign of zero. NaN payloads are immaterial to the comparison. */
function bits(value) {
  buffer.setFloat64(0, value);
  return buffer.getBigUint64(0).toString(16).padStart(16, '0');
}

function number(word) {
  buffer.setBigUint64(0, BigInt('0x' + word));
  return buffer.getFloat64(0);
}

function resultBits(x) {
  return Number.isNaN(x) ? '7ff8000000000000' : bits(x);
}

/** Fail closed on truncation, extra output, protocol errors and numeric differences. */
export function compareReplies(cases, text, seed) {
  const lines = text.split(/\r?\n/);
  if (lines.pop() !== '') throw new Error('Missing final newline, seed ' + seed);
  if (lines.shift() !== version) throw new Error('Wrong oracle version, seed ' + seed);
  if (lines.length !== cases.length) {
    throw new Error(
      `Oracle returned ${lines.length} replies to ${cases.length} requests, seed ${seed}`
    );
  }
  for (const [i, { request, actual }] of cases.entries()) {
    if (lines[i].startsWith('ERR') || actual !== lines[i]) {
      throw new Error(`seed=${seed} request="${request}" model="${lines[i]}" runtime="${actual}"`);
    }
  }
}

/** Reproducible 32-bit words and independent high/low halves for binary64. */
function generator(seed) {
  let state = seed;
  const next = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0);
  return function sample() {
    buffer.setUint32(0, next());
    buffer.setUint32(4, next());
    return buffer.getFloat64(0);
  };
}

const boundary = [
  0,
  -0,
  1,
  -1,
  2,
  -2,
  0.5,
  -0.5,
  Number.MIN_VALUE,
  -Number.MIN_VALUE,
  2 ** -1022 - Number.MIN_VALUE,
  2 ** -1022,
  2 ** -1022 + Number.MIN_VALUE,
  2 ** -480,
  2 ** 400,
  2 ** 990,
  Number.MAX_VALUE,
  -Number.MAX_VALUE,
  Infinity,
  -Infinity,
  NaN,
  Math.PI,
  0.1,
  1 / 3,
  1e-7,
  1e23,
  Number.MAX_SAFE_INTEGER,
  number('3fefffffffffffff'),
  number('3ff0000000000001'),
  number('fff0000000000001'),
];

/** Exercise exactly the loops emitted by asc, including signed zeros and subnormal inputs. */
function* arrayCases(sample, count) {
  const pairs = boundary.flatMap((a) => boundary.map((b) => [a, b]));
  for (const e of [-1021, -480, -1, 0, 1, 400, 970, 1023]) {
    // Midpoint between an even and an odd significand, in either parity order.
    const unit = 2 ** e,
      half = 2 ** (e - 53);
    pairs.push([unit, half], [unit + 2 * half, half], [-unit, -half], [unit, -unit + half]);
  }
  for (let i = 0; i < count; i++) {
    const a = sample();
    const b = sample();
    pairs.push([a, b]);
    if (i % 8 === 0) pairs.push([a, -a * (1 - Number.EPSILON)]);
    if (i % 8 === 1) pairs.push([a * 2 ** -1022, b * 2 ** -1022]);
  }
  for (let start = 0; start < pairs.length; start += 1024) {
    const rows = pairs.slice(start, start + 1024);
    const left = Float64Array.from(rows, ([x]) => x);
    const right = Float64Array.from(rows, ([, y]) => y);
    for (const op of ['add', 'sub', 'mul', 'div', 'abs', 'sqrt']) {
      const output = new Float64Array(rows.length);
      const unary = op === 'sqrt' || op === 'abs';
      const kernel = kernels['array_' + op];
      if (unary) kernel(left, output);
      else kernel(left, right, output);
      for (let i = 0; i < rows.length; i++) {
        const args = unary ? [rows[i][0]] : rows[i];
        yield { request: [op, ...args.map(bits)].join(' '), actual: resultBits(output[i]) };
      }
    }
  }
}

/** Probe axis-aligned, compensated, rescaled, robust and nonfinite division branches. */
function* complexCases(sample, count) {
  const rows = [
    [3, 4, 3, 4],
    [3, 4, -4, 3],
    [1, 1, Number.MAX_VALUE, Number.MAX_VALUE],
    [2 ** -1022, 2 ** -1022, 2 ** -1022, 2 ** -1022],
    [1, 2, 2 ** 1023, 2 ** -1022],
    [1, 2, 1, Number.MIN_VALUE],
    [Number.MAX_VALUE, Number.MIN_VALUE, 3, 4],
    [Infinity, 1, 2, 1],
    [1, 2, Infinity, -Infinity],
    [NaN, -1, 2, 3],
    [0, 1, NaN, 1],
    [-2.082030915845888, 0, -0.004760055080422427, 0.0013852111737604922],
  ];
  for (const a of [0, -0, 1, -1])
    for (const b of [0, -0, 1, -1]) {
      for (const z of [0, -0])
        for (const x of [0, -0, 2, -2]) {
          rows.push([a, b, x, z]);
          if (x !== 0) rows.push([a, b, z, x]);
        }
    }
  for (let i = 0; i < count; i++) rows.push([sample(), sample(), sample(), sample()]);
  for (const args of rows) {
    const [a, b, c, d] = args;
    const x = new Complex(a, b),
      y = new Complex(c, d);
    for (const [op, z] of [
      ['cmul', x.multiply(y)],
      ['cdiv', x.divide(y)],
    ]) {
      yield {
        request: [op, ...args.map(bits)].join(' '),
        actual: resultBits(z.re) + ' ' + resultBits(z.im),
      };
    }
  }
}

/** Check rational components and all significant decimal digits before any rounding back to a Number. */
function* conversionCases(sample, count) {
  for (const x of [...boundary, ...Array.from({ length: count }, sample)]) {
    yield { request: 'decimal ' + bits(x), actual: BigNumber.fromNumber(x).toExponential() };
    for (const cap of [undefined, 64n]) {
      const request =
        'fraction ' + bits(x) + (cap === undefined ? '' : ' ' + cap.toString(16).padStart(16, '0'));
      if (!Number.isFinite(x)) {
        assert.throws(() => Fraction.fromNumber(x, cap), /non-finite/);
        yield { request, actual: 'nonfinite' };
      } else {
        const f = Fraction.fromNumber(x, cap);
        yield { request, actual: f.numerator + '/' + f.denominator };
      }
    }
  }
}

/** Stream in bounded batches so a weekly comparison never holds all the replies in memory. */
export function checkFloatOracle(executable, seed = 3035, weekly = false) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('Expected uint32 seed');
  const run = (requests) =>
    execFileSync(executable, [], {
      input: requests.join('\n') + '\n',
      encoding: 'utf8',
      timeout: weekly ? 120000 : 30000,
      maxBuffer: 4 * 1024 * 1024,
    });
  const triple = [1e16, -1e16, 1];
  const request = ['sum3', ...triple.map(bits)].join(' ');
  const reply = run([request]);
  const [a, b, c] = triple;
  // Multiplication by one and the initial +0 preserve the three nonzero inputs.
  const dot = kernels.array_dot(Float64Array.from(triple), Float64Array.of(1, 1, 1));
  const correct = { request, actual: bits(dot) };
  assert.equal(dot, 1);
  compareReplies([correct], reply, seed);
  assert.throws(
    () => compareReplies([{ request, actual: bits(a + (b + c)) }], reply, seed),
    /sum3/
  );
  assert.throws(() => compareReplies([correct, correct], reply, seed), /1 replies to 2/);
  assert.equal(
    run(['bad', 'sqrt 0', 'abs zzzzzzzzzzzzzzzz', 'div ' + bits(1), 'abs ' + bits(-0)]),
    [version, 'ERR request', 'ERR request', 'ERR request', 'ERR request', bits(0), ''].join('\n')
  );
  // The comparator must distinguish the two zeros even though +0 === -0.
  assert.throws(
    () =>
      compareReplies(
        [{ request: 'add zeros', actual: bits(0) }],
        [version, bits(-0), ''].join('\n'),
        seed
      ),
    /add zeros/
  );
  const sample = generator(seed);
  const counts = {};
  for (const [group, source] of [
    ['wasm', arrayCases(sample, weekly ? 32768 : 512)],
    ['complex', complexCases(sample, weekly ? 1024 : 64)],
    ['conversions', conversionCases(sample, weekly ? 1024 : 64)],
  ]) {
    const pending = [];
    counts[group] = 0;
    const check = () => {
      const text = run(pending.map((row) => row.request));
      compareReplies(pending, text, seed);
      counts[group] += pending.length;
      pending.length = 0;
    };
    for (const row of source) {
      pending.push(row);
      if (pending.length === 1024) check();
    }
    if (pending.length) check();
  }
  return counts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [executable, seed = '3035', mode = 'pr', ...extra] = process.argv.slice(2);
  if (!executable || !['pr', 'weekly'].includes(mode) || extra.length) {
    throw new Error('Usage: float-oracle.mjs <compiled oracle> [seed] [pr|weekly]');
  }
  const started = Date.now();
  const counts = checkFloatOracle(executable, Number(seed), mode === 'weekly');
  console.log(
    'Matched Float.Model',
    process.versions.bun ? 'Bun' : 'Node',
    counts,
    'seed',
    seed,
    'ms',
    Date.now() - started
  );
}
