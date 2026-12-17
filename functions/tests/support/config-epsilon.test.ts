import { describe, it, expect, afterEach, beforeEach, vi, type MockInstance } from 'vitest';
import { config, equal, identity } from '../../src/index.js';
import { DEFAULT_CONFIG, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { configFactory } from '@danielsimonjr/mathts-core/factory-substrate';

/**
 * #1819 (NAT-CFG-1): the package-level `config()` accepts the deprecated mathjs
 * option `epsilon`, with the mapping of the mathjs instance `config`
 * (`configFactory`, the function compat instances use).
 */

const EPSILON_WARNING =
  'Warning: The configuration option "epsilon" is deprecated. Use "relTol" and "absTol" instead.';

describe('config({ epsilon }) on the public API (#1819)', () => {
  // The config is a process-wide singleton: keep a snapshot and put it back.
  const snapshot = { ...DEFAULT_CONFIG };
  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
    for (const key of Object.keys(DEFAULT_CONFIG)) {
      if (!(key in snapshot)) Reflect.deleteProperty(DEFAULT_CONFIG, key);
    }
    Object.assign(DEFAULT_CONFIG, snapshot);
    config({ deterministic: false });
  });

  it('maps epsilon to relTol and absTol, and warns', () => {
    const result = config({ epsilon: 1e-10 });
    expect(result.relTol).toBe(1e-10);
    expect(result.absTol).toBe(1e-10 * 1e-3);
    expect(config().relTol).toBe(1e-10);
    expect(config().absTol).toBe(1e-10 * 1e-3);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(EPSILON_WARNING);
  });

  it('does not store epsilon as a key', () => {
    const result = config({ epsilon: 1e-10 });
    expect('epsilon' in result).toBe(false);
    expect('epsilon' in config()).toBe(false);
    expect('epsilon' in DEFAULT_CONFIG).toBe(false);
    expect(Object.keys(result).sort()).toEqual([...Object.keys(snapshot), 'deterministic'].sort());
  });

  it('does not change the object the caller passed', () => {
    const options = { epsilon: 1e-10 };
    config(options);
    expect(options).toEqual({ epsilon: 1e-10 });
  });

  it('maps exactly as the instance config of configFactory does', () => {
    const instanceState: ConfigOptions = { ...snapshot };
    const instanceConfig = configFactory(instanceState, () => {});
    const viaInstance = instanceConfig({ epsilon: 1e-7, relTol: 0.5, matrix: 'Array' });
    const viaPublic = config({ epsilon: 1e-7, relTol: 0.5, matrix: 'Array' });
    expect(viaInstance.relTol).toBe(1e-7); // epsilon wins over an explicit relTol
    const { deterministic, ...publicKeys } = viaPublic;
    expect(deterministic).toBe(false);
    expect(publicKeys).toEqual(viaInstance);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('the mapped tolerances take effect in comparison functions', () => {
    expect(equal(1, 1 + 1e-9)).toBe(false);
    config({ epsilon: 1e-6 });
    expect(equal(1, 1 + 1e-9)).toBe(true);
    config({ epsilon: 1e-12 });
    expect(equal(1, 1 + 1e-9)).toBe(false);
  });

  it('does not warn without epsilon, and the other keys still work', () => {
    const result = config({
      number: 'BigNumber',
      matrix: 'Array',
      precision: 32,
      relTol: 1e-8,
      absTol: 1e-11,
      predictable: true,
      randomSeed: 'seed',
      legacySubset: true,
      numberFallback: 'BigNumber',
    });
    expect(warn).not.toHaveBeenCalled();
    expect(result).toEqual({
      number: 'BigNumber',
      matrix: 'Array',
      precision: 32,
      relTol: 1e-8,
      absTol: 1e-11,
      predictable: true,
      randomSeed: 'seed',
      legacySubset: true,
      numberFallback: 'BigNumber',
      deterministic: false,
    });
    config({ number: 'number' });
    expect(Array.isArray(identity(2))).toBe(true); // `matrix: 'Array'` is read live
    expect(equal(1, 1 + 1e-9)).toBe(true); // and so is relTol
  });

  it('forwards deterministic beside epsilon', () => {
    const result = config({ epsilon: 1e-10, deterministic: true });
    expect(result.deterministic).toBe(true);
    expect(result.relTol).toBe(1e-10);
    expect('deterministic' in DEFAULT_CONFIG).toBe(false);
  });
});
