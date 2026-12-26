import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as image from '@danielsimonjr/mathts-image';
import * as functions from '../../src/index.js';
import { invokeRuntime } from '../helpers/runtime-call.js';

describe('image integration with functions', () => {
  it('forwards every image binding by identity', () => {
    const api: Record<string, unknown> = functions;
    for (const [name, operation] of Object.entries(image)) {
      expect(api[name], name).toBe(operation);
    }
  });

  // These non-image exports also accept image inputs in the shared reference fixtures.
  for (const [fn, fixture] of [
    ['clip', 'parity-1672/mathcad-ref.json'],
    ['fftshift', 'parity-1674/fourier-dct-ref.json'],
  ] as const) {
    it(`matches the recorded ${fn} image cases`, () => {
      const url = new URL(`../../../image/tests/${fixture}`, import.meta.url);
      const data: { cases: { fn: string; args: unknown[]; expected: unknown }[] } = JSON.parse(
        readFileSync(url, 'utf8')
      );
      const cases = data.cases.filter((c) => c.fn === fn);
      expect(cases.length).toBeGreaterThan(0);
      for (const c of cases) expect(invokeRuntime(functions[fn], ...c.args)).toEqual(c.expected);
    });
  }

  it('dwt rejects a nested image instead of returning NaN', () => {
    expect(() =>
      invokeRuntime(
        functions.dwt,
        [
          [1, 2],
          [3, 4],
        ],
        'haar'
      )
    ).toThrow(TypeError);
    expect(() => invokeRuntime(functions.dwt, [1, '2', 3, 4], 'haar')).toThrow(TypeError);
  });
});
