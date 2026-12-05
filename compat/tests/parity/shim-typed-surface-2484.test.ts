import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';

const CONVERTED_SHIM_EXPORTS = [
  'complex',
  'isPositive',
  'isNegative',
  'isInteger',
  'isPrime',
  'isZero',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'conj',
  're',
  'im',
  'arg',
  'identity',
  'zeros',
  'ones',
  'size',
  'matrix',
  'sparse',
] as const;

describe('converted shim exports preserve real typed-function surface (Refs #2484)', () => {
  it('matches mathjs name and length descriptors', () => {
    for (const name of CONVERTED_SHIM_EXPORTS) {
      const actual: unknown = Reflect.get(compat, name);
      const reference: unknown = Reflect.get(mathjs, name);
      expect(typeof actual, name).toBe('function');
      expect(typeof reference, name).toBe('function');
      if (typeof actual !== 'function' || typeof reference !== 'function') continue;

      expect(actual.name, `${name}.name`).toBe(reference.name);
      expect(actual.length, `${name}.length`).toBe(reference.length);
    }
  });

  it('exposes real non-empty signatures and never fabricated stub _typedFunctionData', () => {
    for (const name of CONVERTED_SHIM_EXPORTS) {
      const actual: unknown = Reflect.get(compat, name);
      const reference: unknown = Reflect.get(mathjs, name);
      expect(typeof actual, name).toBe('function');
      expect(typeof reference, name).toBe('function');
      if (typeof actual !== 'function' || typeof reference !== 'function') continue;

      const sigDesc = Object.getOwnPropertyDescriptor(actual, 'signatures');
      expect(sigDesc, `${name}.signatures descriptor`).toBeDefined();

      const actualSigs: unknown = Reflect.get(actual, 'signatures');
      const refSigs: unknown = Reflect.get(reference, 'signatures');
      expect(typeof actualSigs === 'object' && actualSigs !== null, `${name}.signatures`).toBe(
        true
      );
      expect(typeof refSigs === 'object' && refSigs !== null, `${name}.ref.signatures`).toBe(true);
      if (
        typeof actualSigs === 'object' &&
        actualSigs !== null &&
        typeof refSigs === 'object' &&
        refSigs !== null
      ) {
        const keys = Object.keys(actualSigs);
        expect(keys.length, `${name}.signatures non-empty`).toBeGreaterThan(0);
        expect(keys, `${name}.signatures keys`).toEqual(Object.keys(refSigs));
      }

      if (Object.hasOwn(actual, '_typedFunctionData')) {
        const data: unknown = Reflect.get(actual, '_typedFunctionData');
        expect(typeof data === 'object' && data !== null, `${name}._typedFunctionData`).toBe(true);
        if (typeof data === 'object' && data !== null && 'signatures' in data) {
          expect(Array.isArray(data.signatures), `${name}._typedFunctionData.signatures`).toBe(
            true
          );
          if (Array.isArray(data.signatures)) {
            expect(
              data.signatures.length,
              `${name}._typedFunctionData.signatures non-empty`
            ).toBeGreaterThan(0);
          }
        }
      }
    }
  });
});
