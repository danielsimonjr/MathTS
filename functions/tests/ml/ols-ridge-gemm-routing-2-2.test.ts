import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { backendManager, wasmBackend } from '@danielsimonjr/mathts-matrix';
import { ols, ridge } from '../../src/index.js';

function makeDesign(n: number, p: number, seed = 42): { X: number[][]; y: number[] } {
  let s = seed >>> 0;
  const next = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
  const trueBeta = Array.from({ length: p }, (_, j) => (j + 1) * 0.25 * (j % 2 === 0 ? 1 : -1));
  const X: number[][] = Array.from({ length: n }, () => Array.from({ length: p }, () => next()));
  const y = X.map((row) => {
    let acc = 1.75;
    for (let j = 0; j < p; j++) acc += row[j] * trueBeta[j];
    return acc + 0.01 * next();
  });
  return { X, y };
}

describe('Wave 2.2 (#1803): OLS & ridge WASM SIMD GEMM normal-equations routing', () => {
  beforeAll(async () => {
    await backendManager.initialize();
  });

  afterEach(() => {
    setDeterministic(false);
    vi.restoreAllMocks();
  });

  it('keeps narrow designs (< 13,824 flops) on JS with zero wasmBackend.multiply calls', () => {
    const spy = vi.spyOn(wasmBackend, 'multiply');
    // p_eff = 6 (with intercept), n = 100 -> 6*6*100 = 3,600 < 13,824
    const { X, y } = makeDesign(100, 5, 11);
    ols(X, y);
    ridge(X, y, 0.5);
    expect(spy).toHaveBeenCalledTimes(0);
  });

  it('routes wide OLS designs (>= 13,824 flops) through wasmBackend.multiply and matches JS within 1e-9 relative', () => {
    // p_eff = 25 (with intercept), n = 80 -> 25*25*80 = 50,000 >= 13,824
    const { X, y } = makeDesign(80, 24, 17);

    setDeterministic(true);
    const jsResult = ols(X, y);
    setDeterministic(false);

    const spy = vi.spyOn(wasmBackend, 'multiply');
    const wasmResult = ols(X, y);
    expect(spy).toHaveBeenCalledTimes(1);

    expect(wasmResult.coefficients.length).toBe(jsResult.coefficients.length);
    for (let j = 0; j < jsResult.coefficients.length; j++) {
      const denom = Math.max(1, Math.abs(jsResult.coefficients[j]));
      expect(Math.abs(wasmResult.coefficients[j] - jsResult.coefficients[j]) / denom).toBeLessThan(
        1e-9
      );
      expect(
        Math.abs(wasmResult.stderr[j] - jsResult.stderr[j]) / Math.max(1, jsResult.stderr[j])
      ).toBeLessThan(1e-9);
    }
    expect(Math.abs(wasmResult.r2 - jsResult.r2)).toBeLessThan(1e-11);
    expect(
      Math.abs(wasmResult.fStat - jsResult.fStat) / Math.max(1, Math.abs(jsResult.fStat))
    ).toBeLessThan(1e-9);
  });

  it('routes wide ridge designs (>= 13,824 flops) through wasmBackend.multiply and matches JS within 1e-9 relative', () => {
    // p = 24, n = 80 -> 24*24*80 = 46,080 >= 13,824
    const { X, y } = makeDesign(80, 24, 23);

    setDeterministic(true);
    const jsResult = ridge(X, y, 0.75);
    setDeterministic(false);

    const spy = vi.spyOn(wasmBackend, 'multiply');
    const wasmResult = ridge(X, y, 0.75);
    expect(spy).toHaveBeenCalledTimes(1);

    for (let j = 0; j < jsResult.coefficients.length; j++) {
      const denom = Math.max(1, Math.abs(jsResult.coefficients[j]));
      expect(Math.abs(wasmResult.coefficients[j] - jsResult.coefficients[j]) / denom).toBeLessThan(
        1e-9
      );
    }
    expect(Math.abs(wasmResult.intercept - jsResult.intercept)).toBeLessThan(1e-9);
  });

  it('respects deterministic mode and no-intercept wide designs', () => {
    const { X, y } = makeDesign(80, 24, 31);
    const spy = vi.spyOn(wasmBackend, 'multiply');

    setDeterministic(true);
    const detOls = ols(X, y, { intercept: false });
    const detRidge = ridge(X, y, 1.0, { intercept: false });
    expect(spy).toHaveBeenCalledTimes(0);

    setDeterministic(false);
    const wasmOls = ols(X, y, { intercept: false });
    const wasmRidge = ridge(X, y, 1.0, { intercept: false });
    expect(spy).toHaveBeenCalledTimes(2);

    for (let j = 0; j < detOls.coefficients.length; j++) {
      const denomOls = Math.max(1, Math.abs(detOls.coefficients[j]));
      expect(Math.abs(wasmOls.coefficients[j] - detOls.coefficients[j]) / denomOls).toBeLessThan(
        1e-9
      );
      const denomRidge = Math.max(1, Math.abs(detRidge.coefficients[j]));
      expect(
        Math.abs(wasmRidge.coefficients[j] - detRidge.coefficients[j]) / denomRidge
      ).toBeLessThan(1e-9);
    }
    expect(wasmRidge.intercept).toBe(0);
  });
});
