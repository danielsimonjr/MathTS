import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

const operandOwned = [
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
];
const instanceOwned = [
  'cot',
  'sec',
  'csc',
  'acot',
  'asec',
  'acsc',
  'coth',
  'sech',
  'csch',
  'acoth',
  'asech',
  'acsch',
];

it.each([1, 64, 1050])(
  'preserves exact unary values and unary NaN ownership at precision %d',
  (precision) => {
    const actual = compat.create(compat.all);
    const reference = oracle.create(oracle.all);
    const settings = { precision, rounding: 8 as const };
    const A = actual.BigNumber.clone(settings);
    const referenceCtor = Reflect.get(reference, 'BigNumber');
    const B = referenceCtor.clone(settings);
    const compare = (name: string, text: string, exact?: string) => {
      const x = new A(text);
      const y = new B(text);
      const r = Reflect.get(actual, name)(x);
      const expected = Reflect.get(reference, name)(y);
      expect(r.valueOf()).toBe(expected.valueOf());
      if (exact !== undefined) expect(r.valueOf()).toBe(exact);
      expect(r.constructor).toBe(operandOwned.includes(name) ? A : actual.BigNumber);
      expect(expected.constructor).toBe(operandOwned.includes(name) ? B : referenceCtor);
      expect(r).not.toBe(x);
    };
    compare('acosh', '1', '0');
    for (const negative of ['-1e-1000', '-1', '-1e1000']) compare('acosh', negative, 'NaN');
    compare('atanh', '-1', '-Infinity');
    compare('atanh', '1', 'Infinity');
    for (const name of [...operandOwned, ...instanceOwned]) compare(name, 'NaN', 'NaN');
    for (const text of ['-Infinity', '-0', '0', 'Infinity']) {
      const infinite = text.endsWith('Infinity');
      for (const name of ['sin', 'tan', 'asin', 'atanh'])
        compare(name, text, infinite ? 'NaN' : text);
      compare('cos', text, infinite ? 'NaN' : '1');
      compare('acosh', text, text === 'Infinity' ? 'Infinity' : 'NaN');
      compare('sinh', text, text);
      compare('asinh', text, text);
      compare('cosh', text, text.endsWith('Infinity') ? 'Infinity' : '1');
      compare('tanh', text, text.replace('Infinity', '1'));
    }
  }
);
