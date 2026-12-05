import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';

const ROUNDING_MODES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

interface DecimalShape {
  d: number[] | null;
  e: number | null;
  s: number | null;
  valueOf(): unknown;
}

interface DecimalCtor {
  new (value: number | string | DecimalShape): DecimalShape & {
    plus(other: number | string | DecimalShape): DecimalShape;
    minus(other: number | string | DecimalShape): DecimalShape;
    times(other: number | string | DecimalShape): DecimalShape;
    div(other: number | string | DecimalShape): DecimalShape;
  };
  clone(config: {
    precision?: number;
    rounding?: number;
    minE?: number;
    maxE?: number;
  }): DecimalCtor;
}

function isDecimalCtor(value: unknown): value is DecimalCtor {
  return (
    typeof value === 'function' &&
    'clone' in value &&
    typeof Reflect.get(value, 'clone') === 'function'
  );
}

function getMathjsBigNumber(): DecimalCtor {
  const ctor: unknown = Reflect.get(mathjs, 'BigNumber');
  if (!isDecimalCtor(ctor)) {
    throw new Error('Expected mathjs.BigNumber to be a Decimal constructor with clone()');
  }
  return ctor;
}

function snapshot(value: object) {
  const d: unknown = Reflect.get(value, 'd');
  if (d !== null && !Array.isArray(d)) {
    throw new Error(`Expected BigNumber .d to be an array or null, got ${typeof d}`);
  }
  const e: unknown = Reflect.get(value, 'e');
  if (e !== null && typeof e !== 'number') {
    throw new Error(`Expected BigNumber .e to be a number or null, got ${typeof e}`);
  }
  const s: unknown = Reflect.get(value, 's');
  if (s !== null && typeof s !== 'number') {
    throw new Error(`Expected BigNumber .s to be a number or null, got ${typeof s}`);
  }
  return {
    d,
    hasLeadingWord: d === null ? null : Object.hasOwn(d, 0),
    e,
    s,
    valueOf: value.valueOf(),
  };
}

describe('BigNumber leading-hole signed-zero, scalar, and non-finite arithmetic (#2410)', () => {
  it('matches pinned MathJS across precisions 1-64, all 9 rounding modes, both signs, both zero signs, plus/minus, and both operand orders', () => {
    const MathjsBigNumber = getMathjsBigNumber();
    let comparisons = 0;

    for (let precision = 1; precision <= 64; precision++) {
      for (const rounding of ROUNDING_MODES) {
        const A = compat.BigNumber.clone({ precision, rounding });
        const B = MathjsBigNumber.clone({ precision, rounding });

        for (const input of ['1234567890123456', '-1234567890123456']) {
          for (const zero of ['0', '-0']) {
            for (const op of ['plus', 'minus'] as const) {
              // Left operand has leading hole, right operand is signed zero BigNumber.
              const aLeft = new A(input);
              const bLeft = new B(input);
              delete aLeft.d![0];
              delete bLeft.d![0];
              const actualLeft = aLeft[op](new A(zero));
              const expectedLeft = bLeft[op](new B(zero));
              expect(snapshot(actualLeft)).toEqual(snapshot(expectedLeft));
              expect(actualLeft.constructor).toBe(A);
              comparisons++;

              // Left operand is signed zero BigNumber, right operand has leading hole.
              const aRight = new A(input);
              const bRight = new B(input);
              delete aRight.d![0];
              delete bRight.d![0];
              const actualRight = new A(zero)[op](aRight);
              const expectedRight = new B(zero)[op](bRight);
              expect(snapshot(actualRight)).toEqual(snapshot(expectedRight));
              expect(actualRight.constructor).toBe(A);
              comparisons++;
            }
          }
        }
      }
    }

    expect(comparisons).toBe(9216);
  });

  it('matches pinned MathJS for scalar and non-finite right operands with a multiword leading hole', () => {
    const MathjsBigNumber = getMathjsBigNumber();
    const scalars: Array<number | string> = [
      0,
      -0,
      2,
      -2,
      '0',
      '-0',
      '2',
      Infinity,
      -Infinity,
      NaN,
    ];

    for (const precision of [1, 5, 20, 64]) {
      for (const rounding of ROUNDING_MODES) {
        const A = compat.BigNumber.clone({ precision, rounding });
        const B = MathjsBigNumber.clone({ precision, rounding });

        for (const input of ['1234567890123456', '-1234567890123456']) {
          for (const right of scalars) {
            for (const op of ['plus', 'minus', 'times', 'div'] as const) {
              const a = new A(input);
              const b = new B(input);
              delete a.d![0];
              delete b.d![0];
              const actual = a[op](right);
              const expected = b[op](right);
              expect(snapshot(actual)).toEqual(snapshot(expected));
              expect(actual.constructor).toBe(A);
            }
          }

          for (const nonFinite of [Infinity, -Infinity, NaN]) {
            for (const op of ['plus', 'minus', 'times', 'div'] as const) {
              const a = new A(input);
              const b = new B(input);
              delete a.d![0];
              delete b.d![0];
              const actual = a[op](new A(nonFinite));
              const expected = b[op](new B(nonFinite));
              expect(snapshot(actual)).toEqual(snapshot(expected));
              expect(actual.constructor).toBe(A);
            }
          }
        }
      }
    }
  });

  it('matches pinned MathJS for non-finite left operands with a multiword leading-hole right operand', () => {
    const MathjsBigNumber = getMathjsBigNumber();
    const A = compat.BigNumber.clone({ precision: 20, rounding: 4 });
    const B = MathjsBigNumber.clone({ precision: 20, rounding: 4 });

    for (const left of [Infinity, -Infinity, NaN]) {
      for (const input of ['1234567890123456', '-1234567890123456']) {
        for (const op of ['plus', 'minus', 'times', 'div'] as const) {
          const a = new A(input);
          const b = new B(input);
          delete a.d![0];
          delete b.d![0];
          const actual = new A(left)[op](a);
          const expected = new B(left)[op](b);
          expect(snapshot(actual)).toEqual(snapshot(expected));
          expect(actual.constructor).toBe(A);
        }
      }
    }
  });

  it('matches pinned MathJS for out-of-range scalar and cross-clone right operands', () => {
    const MathjsBigNumber = getMathjsBigNumber();
    const A = compat.BigNumber.clone({ precision: 20, rounding: 4, minE: -100, maxE: 100 });
    const B = MathjsBigNumber.clone({ precision: 20, rounding: 4, minE: -100, maxE: 100 });
    const WideA = compat.BigNumber.clone({ precision: 20, rounding: 4, minE: -1000, maxE: 1000 });
    const WideB = MathjsBigNumber.clone({ precision: 20, rounding: 4, minE: -1000, maxE: 1000 });

    for (const raw of ['1e200', '1e-200', '-1e200', '-1e-200']) {
      for (const op of ['plus', 'minus', 'times', 'div'] as const) {
        const aScalar = new A('1234567890123456');
        const bScalar = new B('1234567890123456');
        delete aScalar.d![0];
        delete bScalar.d![0];
        const actualScalar = aScalar[op](raw);
        const expectedScalar = bScalar[op](raw);
        expect(snapshot(actualScalar)).toEqual(snapshot(expectedScalar));
        expect(actualScalar.constructor).toBe(A);

        const aCross = new A('1234567890123456');
        const bCross = new B('1234567890123456');
        delete aCross.d![0];
        delete bCross.d![0];
        const actualCross = aCross[op](new WideA(raw));
        const expectedCross = bCross[op](new WideB(raw));
        expect(snapshot(actualCross)).toEqual(snapshot(expectedCross));
        expect(actualCross.constructor).toBe(A);
      }
    }
  });
});
