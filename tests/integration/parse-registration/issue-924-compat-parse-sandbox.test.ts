import { describe, it, expect } from 'vitest';
import { create, all } from '@danielsimonjr/mathts-compat';
import { createParse } from '@danielsimonjr/mathts-parser';
import { EXPRESSION_SCOPE_OMIT } from '@danielsimonjr/mathts-expression';

/**
 * The nodes that `createParse(create(all))` builds resolve names against the
 * caller's scope. That scope must hide the same denylisted names that
 * `math.evaluate` hides, or a parsed expression escapes the sandbox.
 */
describe('#924 createParse(create(all)) keeps the expression sandbox', () => {
  it('import({zz: 1}) throws and does not change the instance', () => {
    const math = create(all);
    const evaluate = math.evaluateWithOptions;
    expect(() => Reflect.apply(evaluate, undefined, ['import({zz: 1})'])).toThrow(/import/);
    const node = createParse(math)('import({zz: 1})');
    expect(() => node.compile().evaluate({})).toThrow(/Undefined function import/);
    expect(Reflect.get(math, 'zz')).toBeUndefined();
  });

  it('exports a non-empty denylist', () => {
    expect([...EXPRESSION_SCOPE_OMIT].length).toBeGreaterThan(10);
  });

  it.each([...(EXPRESSION_SCOPE_OMIT ?? [])])('%s("x") cannot be called', (fn) => {
    const math = create(all);
    const evaluate = math.evaluateWithOptions;
    // #1549: compat's default policy follows mathjs, where the expression-
    // building names are instance functions. The denylist holds under the
    // `{ safe: true }` opt-in, which is what this test pins.
    expect(() => evaluate(`${fn}("x")`, {}, { safe: true })).toThrow();
    const node = createParse(math)(`${fn}("x")`);
    expect(() => node.compile().evaluate({})).toThrow(new RegExp(`Undefined function ${fn}`));
  });

  it.each([...(EXPRESSION_SCOPE_OMIT ?? [])])('symbol %s is undefined', (fn) => {
    const math = create(all);
    const node = createParse(math)(fn);
    expect(() => node.compile().evaluate({})).toThrow(/Undefined symbol/);
  });
});

describe('#924 createParse reads a compat config accessor', () => {
  it('0.1 is a BigNumber when the instance is configured for BigNumber', () => {
    const math = create(all, { number: 'BigNumber' });
    expect(math.parse('0.1')).toHaveProperty('value.isBigNumber', true);
    expect(createParse(math)('0.1')).toHaveProperty('value.isBigNumber', true);
  });
});

describe('#924 createParse nodes read a compat config accessor', () => {
  it('[1, 2] is an Array when the instance is configured for Array', () => {
    const math = create(all, { matrix: 'Array' });
    const viaInstance = math.evaluate('[1, 2]');
    const viaFactory = createParse(math)('[1, 2]').compile().evaluate({});
    expect(Array.isArray(viaInstance)).toBe(true);
    expect(viaFactory).toEqual([1, 2]);
  });
});
