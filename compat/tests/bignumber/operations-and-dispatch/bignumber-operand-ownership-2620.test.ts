import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const UNARY_OWNER_AND_VALUE_FUNCTIONS = [
  'exp',
  'sqrt',
  'sin',
  'log',
  'abs',
  'cbrt',
  'cube',
  'expm1',
  'log2',
  'log10',
  'square',
  'cos',
  'tan',
  'sinh',
  'ceil',
  'floor',
  'fix',
  'unaryMinus',
  'unaryPlus',
] as const;

function ctorOf(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  return Reflect.get(Object(value), 'constructor');
}

function asObject(value: unknown, label: string): object {
  if (typeof value !== 'object' || value === null) {
    throw new TypeError(`Expected object for ${label}`);
  }
  return value;
}

function fnOf(obj: object, name: string): (...args: unknown[]) => unknown {
  const value: unknown = Reflect.get(obj, name);
  if (typeof value !== 'function') {
    throw new TypeError(`Expected function for ${name}`);
  }
  return (...args: unknown[]): unknown => Reflect.apply(value, obj, args);
}

it('preserves BigNumber operand ownership and precision across named and configured instances (#2620)', () => {
  const inputs = [
    '1.1234567891234567891',
    '1.123456789123456789123456789',
    '0',
    '-0',
    'Infinity',
    '-Infinity',
    'NaN',
  ];

  function probe(api: object) {
    const create = fnOf(api, 'create');
    const all: unknown = Reflect.get(api, 'all');
    const c20 = asObject(create(all, { precision: 20 }), 'c20');
    const c64 = asObject(create(all, { precision: 64 }), 'c64');
    const owners: object[] = [api, c20, c64];
    const pairs: [object, object][] = [
      [api, c20],
      [c20, api],
      [c64, c20],
      [c20, c64],
    ];

    const results: unknown[] = [];
    for (const fn of UNARY_OWNER_AND_VALUE_FUNCTIONS) {
      for (const [source, target] of pairs) {
        const makeBn = fnOf(source, 'bignumber');
        const call = fnOf(target, fn);
        const same = fnOf(source, fn);
        for (const text of inputs) {
          const x = makeBn(text);
          const y: unknown = call(x);
          const baseline: unknown = same(x);
          const yCtor: unknown = ctorOf(y);
          const baselineCtor: unknown = ctorOf(baseline);
          // Cross-instance call must always match calling on the operand's own instance.
          expect(yCtor).toBe(baselineCtor);
          expect(String(y)).toBe(String(baseline));
          results.push([
            fn,
            owners.indexOf(source),
            owners.indexOf(target),
            text,
            typeof y === 'object' && y !== null && Reflect.get(y, 'isBigNumber') === true,
            owners.findIndex((owner) => yCtor === Reflect.get(owner, 'BigNumber')),
            String(y),
          ]);
        }
      }
    }
    return results;
  }

  expect(probe(compat)).toEqual(probe(mathjs));
});

it('preserves BigNumber operand ownership and precision for log1p across instances (#2620)', () => {
  const inputs = [
    '1.1234567891234567891',
    '1.123456789123456789123456789',
    '0',
    '-0',
    '-1',
    '-2',
    'Infinity',
    '-Infinity',
    'NaN',
  ];

  function probe(api: object) {
    const create = fnOf(api, 'create');
    const all: unknown = Reflect.get(api, 'all');
    const c20 = asObject(create(all, { precision: 20 }), 'c20');
    const c64 = asObject(create(all, { precision: 64 }), 'c64');
    const c20p = asObject(create(all, { precision: 20, predictable: true }), 'c20p');
    const c64p = asObject(create(all, { precision: 64, predictable: true }), 'c64p');
    const owners: object[] = [api, c20, c64, c20p, c64p];
    const pairs: [object, object][] = [
      [api, c20],
      [c20, api],
      [c64, c20],
      [c20, c64],
      [c64, c20p],
      [c20, c64p],
    ];

    const results: unknown[] = [];
    for (const [source, target] of pairs) {
      const makeBn = fnOf(source, 'bignumber');
      const call = fnOf(target, 'log1p');
      const same = fnOf(source, 'log1p');
      for (const text of inputs) {
        const x = makeBn(text);
        const y: unknown = call(x);
        const yCtor: unknown = ctorOf(y);
        const isBn = typeof y === 'object' && y !== null && Reflect.get(y, 'isBigNumber') === true;
        const isCx = typeof y === 'object' && y !== null && Reflect.get(y, 'isComplex') === true;
        if (isBn && target !== c20p && target !== c64p) {
          const baseline: unknown = same(x);
          expect(yCtor).toBe(ctorOf(baseline));
          expect(String(y)).toBe(String(baseline));
        }
        const ownerIdx = isBn
          ? owners.findIndex((owner) => yCtor === Reflect.get(owner, 'BigNumber'))
          : isCx
            ? owners.findIndex((owner) => yCtor === Reflect.get(owner, 'Complex'))
            : -1;
        // Skip string-value comparison against mathjs only when an over-precision 28-digit
        // input is stored in a precision-20 BigNumber: mathjs rounds x.plus(1) to 20 digits
        // before ln(), whereas MathTS computes x.log1p() accurately (#1118).
        const isOverPrecisionC20 = source === c20 && text === '1.123456789123456789123456789';
        results.push([
          owners.indexOf(source),
          owners.indexOf(target),
          text,
          isBn,
          isCx,
          ownerIdx,
          isOverPrecisionC20 ? String(y).length : String(y),
        ]);
      }
    }

    // Two-argument log1p(x, base) across precision-20 and precision-64 instances
    const x64 = fnOf(c64, 'bignumber')('1.123456789123456789123456789');
    const b20 = fnOf(c20, 'bignumber')('2.23456789123456789');
    const x20 = fnOf(c20, 'bignumber')('1.1234567891234567891');
    const b64 = fnOf(c64, 'bignumber')('2.23456789123456789123456789');
    for (const [target, x, base] of [
      [c20, x64, b20],
      [c64, x20, b64],
    ] as const) {
      const y: unknown = fnOf(target, 'log1p')(x, base);
      const yCtor: unknown = ctorOf(y);
      results.push([
        '2-arg',
        owners.indexOf(target),
        owners.findIndex((owner) => yCtor === Reflect.get(owner, 'BigNumber')),
        String(y),
      ]);
    }

    return results;
  }

  expect(probe(compat)).toEqual(probe(mathjs));
});

it('handles decimal.js Decimal operands without .log1p() in compat.log1p (#2620)', () => {
  const m64 = mathjs.create(mathjs.all, { precision: 64 });
  const c20 = compat.create(compat.all, { precision: 20 });
  const inputs = ['1e-30', '1.123456789123456789123456789', '0', '-0', '-1', '-2'];

  for (const text of inputs) {
    const x = m64.bignumber(text);
    // mathjs BigNumber is a decimal.js Decimal subclass and has no .log1p method.
    expect('log1p' in x).toBe(false);

    const compatResult: unknown = c20.log1p(x);
    const mathjsResult: unknown = m64.log1p(x);
    expect(String(compatResult)).toBe(String(mathjsResult));

    const isBn =
      typeof mathjsResult === 'object' &&
      mathjsResult !== null &&
      Reflect.get(mathjsResult, 'isBigNumber') === true;
    if (isBn) {
      expect(ctorOf(compatResult)).toBe(ctorOf(mathjsResult));
    }
  }
});
