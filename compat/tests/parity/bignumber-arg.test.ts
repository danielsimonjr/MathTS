import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS BigNumber phases and signatures on named, full, and selected surfaces', () => {
  const settings = { precision: 7 };
  const instance = compat.create(compat.all, settings);
  const referenceInstance = mathjs.create(mathjs.all, settings);
  const selected = compat.create(
    {
      argDependencies: compat.argDependencies,
      bignumberDependencies: compat.bignumberDependencies,
      matrixDependencies: compat.matrixDependencies,
    },
    settings
  );
  const referenceSelected = mathjs.create(
    {
      argDependencies: mathjs.argDependencies,
      bignumberDependencies: mathjs.bignumberDependencies,
      matrixDependencies: mathjs.matrixDependencies,
    },
    settings
  );
  for (const [actual, reference] of [
    [compat, mathjs],
    [instance, referenceInstance],
    [selected, referenceSelected],
  ] as const) {
    const phase = Reflect.get(actual, 'arg');
    const referencePhase = Reflect.get(reference, 'arg');
    const signatures = Reflect.get(phase, 'signatures');
    const expectedSignatures = Reflect.get(referencePhase, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(expectedSignatures));

    for (const input of ['NaN', 'Infinity', '-Infinity', '-0', '0', '-2']) {
      const value = actual.bignumber(input);
      const expected = reference.bignumber(input);
      const expectedPhase = referencePhase(expected).valueOf();
      const arrayPhase = phase([value]) as unknown[];
      const matrixPhase = phase(actual.matrix([[value]])) as { get(index: number[]): unknown };
      const candidates = [
        phase(value),
        arrayPhase[0],
        matrixPhase.get([0, 0]),
        signatures.BigNumber(value),
      ];

      for (const candidate of candidates) {
        expect(String(candidate), input).toBe(expectedPhase);
        expect(Reflect.get(Object(candidate), 'constructor'), input).toBe(value.constructor);
      }
    }
  }

  expect(String(compat.arg(instance.bignumber(-2)))).toBe(
    String(mathjs.arg(referenceInstance.bignumber(-2)))
  );
});
