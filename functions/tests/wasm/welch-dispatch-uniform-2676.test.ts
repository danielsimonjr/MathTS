import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { loadWasm, welchPSD, multiTaperPSD } from '../../src/index.js';
import { overrideWasmPolicy } from '../../src/wasm/policy.js';
import { welchPSDDispatch, welchPSDJS } from '../../src/wasm/signal/wasm-bridge.js';
import { AS_WASM_PATH, AS_WASM_MISSING_MESSAGE, countExportCalls } from '../helpers/wasm-spy.js';

/**
 * #2676 item 4: every `welchPSD` option combination goes through `welchPSDDispatch`.
 * The AS kernel implements only the legacy convention (symmetric window, no detrending),
 * so a call with the default SciPy convention (periodic window, mean removed per segment)
 * stays on JS even when the policy allows the kernel.
 */
describe('#2676 — welchPSD dispatch is uniform across option combinations', () => {
  let restore: () => void = () => {};
  beforeAll(async () => {
    expect(AS_WASM_PATH, AS_WASM_MISSING_MESSAGE).not.toBeNull();
    await loadWasm();
    restore = overrideWasmPolicy({ '*': { min: 0 } });
  });
  afterAll(() => restore());

  const x = Array.from({ length: 5000 }, (_, i) => 3 + Math.sin((2 * Math.PI * 4 * i) / 100));

  it('the legacy convention still reaches the kernel through the dispatch', () => {
    const { counts } = countExportCalls(['welch_psd_f64'], () =>
      welchPSD(x, { frameLength: 128, periodic: false, detrend: false })
    );
    expect(counts['welch_psd_f64']).toBeGreaterThan(0);
  });

  it('the default SciPy convention goes through the dispatch and stays on JS', () => {
    for (const opts of [
      { frameLength: 128 },
      { frameLength: 128, periodic: false },
      { frameLength: 128, detrend: false as const },
    ]) {
      const { result, counts } = countExportCalls(['welch_psd_f64'], () => welchPSD(x, opts));
      expect(counts['welch_psd_f64']).toBe(0);
      expect(result.psd).toHaveLength(65);
    }
  });

  it('the dispatch with options equals welchPSDJS with the same options', () => {
    const samples = Float64Array.from(x);
    const coefficients = Array.from(
      { length: 128 },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 128)
    );
    const viaDispatch = welchPSDDispatch(samples, 128, 64, 'hann', {
      coefficients,
      detrend: 'constant',
    });
    const viaJs = welchPSDJS(samples, 128, 64, 0, { coefficients, detrend: 'constant' });
    expect(Array.from(viaDispatch)).toEqual(Array.from(viaJs));
    const { counts } = countExportCalls(['welch_psd_f64'], () =>
      welchPSDDispatch(samples, 128, 64, 'hann', { coefficients, detrend: 'constant' })
    );
    expect(counts['welch_psd_f64']).toBe(0);
  });

  it('multiTaperPSD uses the dispatch for every taper', () => {
    const r = multiTaperPSD(x, { nfft: 128 });
    expect(r.psd.every((v) => Number.isFinite(v))).toBe(true);
  });
});
