import { describe, it, expect } from 'vitest';
import { parse } from '@danielsimonjr/mathts-functions';
import { toLeanTerm, toLeanDefinition } from '../src/index.js';

const rat = { type: 'Rat', decimals: 'exact' } as const;
describe('Lean arithmetic exporter', () => {
  it('types every numeral and preserves operand order', () => {
    expect(toLeanTerm(parse('1/2'), rat).term).toBe('((1 : Rat) / (2 : Rat))');
    expect(toLeanTerm(parse('3-5'), { ...rat, type: 'Int' }).term).toBe('((3 : Int) - (5 : Int))');
    expect(toLeanTerm(parse('-(+x)*2+x'), rat).term).toBe('(((-x0) * (2 : Rat)) + x0)');
  });
  it('uses the stored decimal spelling, including exponents', () => {
    for (const s of ['0.1', '0.10000000000000001'])
      expect(toLeanTerm(parse(s), rat).term).toBe('((1 : Rat) / (10 : Rat))');
    expect(toLeanTerm(parse('1.2e-7'), rat).term).toBe('((12 : Rat) / (100000000 : Rat))');
    expect(() => toLeanTerm(parse('0.1'), { ...rat, decimals: 'reject' })).toThrow();
  });
  it('retains each domain condition and natural exponent', () => {
    const t = toLeanTerm(parse('x/x+y^(-2)/(x-1)'), rat);
    expect(t.nonzero).toEqual(['x0', 'x1', '(x0 - (1 : Rat))']);
    expect(t.term).toContain('((1 : Rat) / (x1 ^ (2 : Nat)))');
  });
  it('preserves formal parameter order even for unused arguments', () => {
    const t = toLeanDefinition(parse('g(z,x)=x^2'), { ...rat, type: 'CommRing' });
    expect(t.term).toBe(
      'def f0 {R : Type} [Lean.Grind.CommRing R] (x0 : R) (x1 : R) : R := (x1 ^ (2 : Nat))'
    );
    expect(t.fn.name).toBe('g');
    expect(() => toLeanDefinition(parse('g(x)=y'), rat)).toThrow();
  });
  it('keeps all original symbols out of source', () => {
    for (const name of ['fun', 'at', '»', '-/', '\n#eval IO.println 1']) {
      const expr = { type: 'SymbolNode', name };
      const t = toLeanDefinition(
        { type: 'FunctionAssignmentNode', name, params: [name], expr },
        rat
      );
      expect(t.term).toBe('def f0 (x0 : Rat) : Rat := x0');
      expect(t.variables).toEqual([{ lean: 'x0', name }]);
      expect(() => toLeanTerm({ type: 'ConstantNode', value: name }, rat)).toThrow();
    }
  });
  it('rejects unsupported operations, malformed inputs and unsafe numbers', () => {
    for (const s of [
      'sqrt(x)',
      'exp(x)',
      'log(x)',
      'sin(x)',
      'x^y',
      'x^0.5',
      'x!',
      'x=3',
      '9007199254740992',
      '[1,2]',
    ])
      expect(() => toLeanTerm(parse(s), rat)).toThrow();
    for (const type of ['CommRing', 'Int'] as const)
      for (const s of ['1/2', 'x^-1', '0.5'])
        expect(() => toLeanTerm(parse(s), { ...rat, type })).toThrow();
    for (const value of [NaN, Infinity, true, null, {}, '42'])
      expect(() => toLeanTerm({ type: 'ConstantNode', value }, rat)).toThrow();
    expect(() =>
      toLeanTerm(
        { type: 'OperatorNode', op: '+', fn: 'divide', args: [parse('1'), parse('2')] },
        rat
      )
    ).toThrow();
  });
});
