import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function snapshot(api: object, scope: object) {
  const unit = Reflect.get(api, 'createUnitFunction')(scope);
  const shapes = [
    (x: bigint) => unit(x),
    (x: bigint) => unit(x, 'cm'),
    (x: bigint) => unit([x])[0],
    (x: bigint) => unit.signatures.Array([x])[0],
    (x: bigint) => unit(Reflect.get(api, 'sparse')([[x]])).get([0, 0]),
  ];
  const results = [1n, -1n, 2n ** 54n, -(2n ** 54n)].flatMap((x) =>
    shapes.map((call) => {
      try {
        const { value } = call(x);
        return [Reflect.get(api, 'typeOf')(value), String(value)];
      } catch (error) {
        return [error instanceof TypeError, (error as Error).message];
      }
    })
  );
  return { results, signatureKeys: Object.keys(unit.signatures) };
}

it('matches bigint dispatch in the named registry and direct unit factory', () => {
  expect(snapshot(compat, compat)).toEqual(snapshot(mathjs, mathjs));
  for (const type of ['BigNumber', 'Fraction']) {
    for (const api of [mathjs, compat]) {
      const dispatch = Reflect.get(api, 'typed')('quantity', { [type]: (x: unknown) => x });
      expect(dispatch(2n).constructor).toBe(Reflect.get(api, type));
    }
  }
});

it('honors the conversion installed on a caller-supplied registry', () => {
  function injected(api: object) {
    const scope = Reflect.get(api, 'create')(Reflect.get(api, 'all'));
    scope.typed.clearConversions();
    scope.typed.addConversion({
      from: 'bigint',
      to: 'Fraction',
      convert: () => new scope.Fraction(7, 2),
    });
    return snapshot(api, scope);
  }
  expect(injected(compat)).toEqual(injected(mathjs));
});

it('uses MathJS numeric overload precedence for unrelated named dispatchers', () => {
  for (const keys of [
    ['Fraction', 'number'],
    ['BigNumber', 'Fraction'],
    ['BigNumber', 'number'],
    ['Fraction', 'number', 'BigNumber', 'bigint'],
  ]) {
    const signatures = Object.fromEntries(keys.map((key) => [key, () => key]));
    const dispatch = (api: object) => Reflect.get(api, 'typed')('probe', signatures);
    for (const value of [2n, 2]) {
      expect(dispatch(compat)(value)).toBe(dispatch(mathjs)(value));
    }
  }
});
