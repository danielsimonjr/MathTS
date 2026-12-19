import { members } from '../../parity/runtime.js';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { createFreqz, createZpk2tf } from '../../../src/index.js';

type Call = (...args: unknown[]) => unknown;
type Signal = Call & { signatures: Record<string, Call> };
type Factory = (scope: Record<string, unknown>) => Signal;
const factories = { createFreqz, createZpk2tf };

for (const name of ['createFreqz', 'createZpk2tf'] as const) {
  describe(name, () => {
    const oracle = (members(mathjs, 'createFft') as Record<string, Factory>)[name];
    const candidate = factories[name] as Factory;

    it('matches every direct MathJS row, including the default grid and gain', () => {
      const expected = oracle(mathjs);
      const actual = candidate(mathjs);
      expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
      for (const [key, run] of Object.entries(expected.signatures)) {
        const args = key.split(',').map((type, index) => {
          const data = index === 0 ? [1, 2] : index === 1 ? [2, 1] : [0, 1];
          return type === 'number' ? 3 : type === 'Matrix' ? mathjs.matrix(data) : data;
        });
        expect(actual.signatures[key](...args), key).toEqual(run(...args));
      }
    });

    it('uses the supplied typed registry, scalar operations and constructors', () => {
      function probe(create: Factory) {
        const calls: string[] = [];
        const frequencies = mathjs.matrix([0, 1]);
        const scope: Record<string, unknown> = { ...mathjs };
        for (const dep of ['Complex', 'add', 'multiply', 'divide', 'matrix', 'number']) {
          scope[dep] = (...args: unknown[]) => {
            calls.push(dep === 'matrix' && args[0] === frequencies ? 'matrix(input)' : dep);
            return (mathjs[dep as keyof typeof mathjs] as Call)(...args);
          };
        }
        scope.typed = (fn: string, rows: Record<string, Call>) => {
          calls.push(fn, ...Object.keys(rows));
          return mathjs.typed(fn, rows);
        };
        const run = create(scope);
        const value =
          name === 'createFreqz'
            ? run(mathjs.matrix([1, 2]), mathjs.matrix([2]), frequencies)
            : run([mathjs.bignumber(1), 2], [-1], 2);
        return { calls, value };
      }
      expect(probe(candidate)).toEqual(probe(oracle));
    });
  });
}
