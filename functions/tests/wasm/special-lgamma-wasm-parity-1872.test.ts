/**
 * #1872: the AssemblyScript `lgamma_f64` kernel (dispatched for arrays from 1,048,576 elements, see
 * `src/wasm/policy.ts`) is a line-for-line port of the JS `lgammaScalar`, so `lgamma` of an array gives
 * the same bits as `lgamma` of each element, on either path. Measured here on every region of the
 * algorithm (shift, Taylor series at 1 and 2, Stirling, reflection, tiny and huge arguments,
 * poles).
 *
 * Skipped when no AS artifact is present (the CI skip budget fails on that).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { wasmLoader } from '../../src/wasm/WasmLoader.js';
import { lgammaDispatch } from '../../src/wasm/special/wasm-bridge.js';
import { lgammaScalar } from '../../src/wasm/special/scalars.js';
import { overrideWasmPolicy } from '../../src/wasm/policy.js';
import { AS_WASM_PATH, countExportCalls } from '../helpers/wasm-spy.js';

const describeIfAS = AS_WASM_PATH ? describe : describe.skip;

let restoreWasmPolicy = (): void => {};
beforeAll(() => {
  restoreWasmPolicy = overrideWasmPolicy({ '*': { min: 0 } });
});
afterAll(() => {
  restoreWasmPolicy();
});

function inputs(): Float64Array {
  const xs: number[] = [];
  let s = 1872;
  const r = (): number => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let e = -320; e <= 305; e += 0.25) xs.push(10 ** e * (1 + r()));
  for (let i = 0; i < 4000; i++) xs.push((r() - 0.5) * 400);
  for (let i = 0; i < 2000; i++) xs.push(r() * 24 - 12);
  for (const c of [1, 2]) for (let e = -17; e <= -1; e += 0.25) xs.push(c + 10 ** e, c - 10 ** e);
  for (let k = 0; k <= 200; k++) xs.push(-k, -k - 0.5, -k + 1e-9, k + 0.5);
  xs.push(0, -0, Infinity, -Infinity, NaN, 1, 2, 2.6e305, 5e-324);
  return Float64Array.from(xs);
}

describeIfAS('lgamma: the AS kernel returns the bits of the JS scalar (#1872)', () => {
  beforeAll(async () => {
    wasmLoader.reset();
    await wasmLoader.load(AS_WASM_PATH!);
  }, 30_000);

  afterAll(() => {
    wasmLoader.reset();
  });

  it('lgamma_f64 equals lgammaScalar bit for bit', () => {
    const xs = inputs();
    const { result, counts } = countExportCalls(['lgamma_f64'], () => lgammaDispatch(xs));
    expect(counts.lgamma_f64).toBeGreaterThan(0);
    const mismatches: string[] = [];
    for (let i = 0; i < xs.length; i++) {
      const want = lgammaScalar(xs[i]);
      if (!Object.is(result[i], want)) mismatches.push(`${xs[i]}: ${result[i]} vs ${want}`);
    }
    expect(mismatches.slice(0, 5)).toEqual([]);
    expect(xs.length).toBeGreaterThan(9000);
  });
});
