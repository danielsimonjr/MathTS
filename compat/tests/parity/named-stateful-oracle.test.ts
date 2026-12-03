import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const surfaces = [compat, compat.default, mathjs] as const;

it('matches named and instance expression APIs against MathJS', () => {
  const results = surfaces.map((math) => {
    const session = math.parser();
    session.evaluate('x = 4');
    const parsed = math.parse('2 * x + 1');
    return {
      parse: parsed.toString(),
      parsedEvaluation: parsed.compile().evaluate({ x: 3 }),
      compiledEvaluation: math.compile('2 * x + 1').evaluate(new Map([['x', 3]])),
      evaluation: math.evaluate('2 * x + 1', { x: 3 }),
      sessionEvaluation: session.evaluate('2 * x + 1'),
      sessionValue: session.get('x'),
      print: math.print('x = $x', { x: 3 }),
    };
  });

  expect(results[0]).toEqual(results[2]);
  expect(results[1]).toEqual(results[2]);
});

it('matches named and instance JSON hooks against MathJS', () => {
  const results = surfaces.map((math) => {
    const value = {
      complex: math.complex(2, -3),
      fraction: math.fraction(2, 3),
      matrix: math.matrix([[1, 2]]),
    };
    const encoded = JSON.stringify(value, math.replacer);
    const decoded = JSON.parse(encoded, math.reviver);

    return {
      encoded: JSON.parse(encoded),
      types: Object.values(decoded).map((entry) => math.typeOf(entry)),
      values: Object.values(decoded).map((entry) => String(entry)),
    };
  });

  expect(results[0]).toEqual(results[2]);
  expect(results[1]).toEqual(results[2]);
});

it('matches named and instance chain evaluation against MathJS', () => {
  const expected = mathjs.chain(2).add(3).multiply(4).done();

  expect(compat.chain(2).add(3).multiply(4).done()).toEqual(expected);
  expect(compat.default.chain(2).add(3).multiply(4).done()).toEqual(expected);
});
