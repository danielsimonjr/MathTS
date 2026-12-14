import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import { sweepPool } from '../../parity/oracle-harness/sweep.js';

it.each(['combinations', 'composition', 'permutations'])(
  'matches %s on inputs built by each library',
  (name) => {
    expect([...sweepPool({ only: [name] }).labels]).toEqual([]);
  }
);

it('matches composition signatures and bigint conversion on named and instance calls', () => {
  const actual = compat.create(compat.all);
  const expected = oracle.create(oracle.all);
  for (const [candidate, reference] of [
    [compat.composition, oracle.composition],
    [actual.composition, expected.composition],
  ]) {
    const signatures = Reflect.get(candidate, 'signatures');
    const oracleSignatures = Reflect.get(reference, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(oracleSignatures));
    expect(signatures['number,number'](5, 2)).toBe(oracleSignatures['number,number'](5, 2));
    expect(Reflect.apply(candidate, undefined, [3n, 2n])).toBe(
      Reflect.apply(reference, undefined, [3n, 2n])
    );
    expect(() => Reflect.apply(candidate, undefined, [9007199254740993n, 1n])).toThrow(
      /Cannot implicitly convert bigint to number/
    );
  }
  const actualBig = Reflect.get(actual.composition, 'signatures')['BigNumber,number'](
    actual.bignumber(15),
    4
  );
  const expectedBig = Reflect.get(expected.composition, 'signatures')['BigNumber,number'](
    expected.bignumber(15),
    4
  );
  expect(actualBig).toBeInstanceOf(actual.BigNumber);
  expect(String(actualBig)).toBe(String(expectedBig));
});

it('exposes the native compatibility signatures for Bell, Catalan and Stirling numbers', () => {
  const actual = compat.create(compat.all);
  const expected = oracle.create(oracle.all);
  for (const [name, signature, args] of [
    ['bellNumbers', 'number', [5]],
    ['catalan', 'bigint', [5n]],
    ['stirlingS2', 'bigint,number', [5n, 3]],
  ] as const) {
    for (const [candidate, reference] of [
      [compat[name], oracle[name]],
      [actual[name], expected[name]],
    ]) {
      const signatures = Reflect.get(candidate, 'signatures');
      const oracleSignatures = Reflect.get(reference, 'signatures');
      expect(Object.keys(signatures).sort()).toEqual(Object.keys(oracleSignatures).sort());
      expect(Reflect.apply(signatures[signature], undefined, args)).toBe(
        Reflect.apply(oracleSignatures[signature], undefined, args)
      );
      expect(Reflect.apply(candidate, undefined, args)).toBe(
        Reflect.apply(reference, undefined, args)
      );
    }
  }
});

it('matches the rounding and cached decimal results of the Stirling recurrence', () => {
  const actual = compat.create(compat.all, { precision: 7 });
  const expected = oracle.create(oracle.all, { precision: 7 });
  for (const precision of [7, 25, 7]) {
    actual.config({ precision });
    expected.config({ precision });
    for (const [n, k] of [
      [25, 10],
      [23, 11],
    ]) {
      const got = actual.stirlingS2(actual.bignumber(n), actual.bignumber(k));
      const reference = expected.stirlingS2(expected.bignumber(n), expected.bignumber(k));
      expect(got).toBeInstanceOf(actual.BigNumber);
      expect(String(got)).toBe(String(reference));
    }
  }
});

it('preserves Stirling BigNumber cache above 10,000 cells across precision, maxE, and mutation', () => {
  const actual = compat.create(compat.all, { precision: 12 });
  const expected = oracle.create(oracle.all, { precision: 12 });

  const first = actual.stirlingS2(actual.bignumber(125), actual.bignumber(79));
  const refFirst = expected.stirlingS2(expected.bignumber(125), expected.bignumber(79));
  expect(String(first)).toBe(String(refFirst));

  actual.config({ precision: 7 });
  expected.config({ precision: 7 });

  const second = actual.stirlingS2(actual.bignumber(125), actual.bignumber(79));
  const refSecond = expected.stirlingS2(expected.bignumber(125), expected.bignumber(79));
  expect(second).toBe(first);
  expect(String(second)).toBe(String(refSecond));

  const neighbor = actual.stirlingS2(actual.bignumber(126), actual.bignumber(79));
  const refNeighbor = expected.stirlingS2(expected.bignumber(126), expected.bignumber(79));
  expect(String(neighbor)).toBe(String(refNeighbor));

  const intermediate = actual.stirlingS2(actual.bignumber(124), actual.bignumber(78));
  const refIntermediate = expected.stirlingS2(expected.bignumber(124), expected.bignumber(78));
  expect(String(intermediate)).toBe(String(refIntermediate));

  actual.BigNumber.config({ maxE: 50 });
  const expectedBigNumber: unknown = Reflect.get(expected, 'BigNumber');
  if (typeof expectedBigNumber === 'function' && 'config' in expectedBigNumber) {
    const configFn: unknown = Reflect.get(expectedBigNumber, 'config');
    if (typeof configFn === 'function') {
      configFn.call(expectedBigNumber, { maxE: 50 });
    }
  }
  const unclamped = actual.stirlingS2(actual.bignumber(123), actual.bignumber(77));
  const refUnclamped = expected.stirlingS2(expected.bignumber(123), expected.bignumber(77));
  expect(String(unclamped)).toBe(String(refUnclamped));
  expect(typeof unclamped === 'object' && unclamped !== null).toBe(true);
  if (typeof unclamped === 'object' && unclamped !== null) {
    expect(Reflect.get(unclamped, 'e')).toBeGreaterThan(50);
  }

  const mutActual = compat.create(compat.all, { precision: 12 });
  const mutExpected = oracle.create(oracle.all, { precision: 12 });
  const cell = mutActual.stirlingS2(mutActual.bignumber(125), mutActual.bignumber(79));
  const refCell = mutExpected.stirlingS2(mutExpected.bignumber(125), mutExpected.bignumber(79));
  expect(typeof cell === 'object' && cell !== null).toBe(true);
  if (
    typeof cell === 'object' &&
    cell !== null &&
    typeof refCell === 'object' &&
    refCell !== null
  ) {
    const digits: unknown = Reflect.get(cell, 'd');
    const refDigits: unknown = Reflect.get(refCell, 'd');
    expect(Array.isArray(digits) && Array.isArray(refDigits)).toBe(true);
    if (Array.isArray(digits) && Array.isArray(refDigits)) {
      digits[0] = (typeof digits[0] === 'number' ? digits[0] : 0) + 1;
      refDigits[0] = (typeof refDigits[0] === 'number' ? refDigits[0] : 0) + 1;
    }
  }
  expect(String(mutActual.stirlingS2(mutActual.bignumber(126), mutActual.bignumber(79)))).toBe(
    String(mutExpected.stirlingS2(mutExpected.bignumber(126), mutExpected.bignumber(79)))
  );
});

it('retains identity and mutation visibility for lazily materialized intermediate Stirling cells', () => {
  const actual = compat.create(compat.all, { precision: 12 });
  const expected = oracle.create(oracle.all, { precision: 12 });

  // Populate compact cache up to (130, 80) without returning intermediate cell (120, 75).
  actual.stirlingS2(actual.bignumber(130), actual.bignumber(80));
  expected.stirlingS2(expected.bignumber(130), expected.bignumber(80));

  // Lazily materialize intermediate cell (120, 75) and verify repeated calls return the same object.
  const mid1 = actual.stirlingS2(actual.bignumber(120), actual.bignumber(75));
  const mid2 = actual.stirlingS2(actual.bignumber(120), actual.bignumber(75));
  const refMid1 = expected.stirlingS2(expected.bignumber(120), expected.bignumber(75));
  const refMid2 = expected.stirlingS2(expected.bignumber(120), expected.bignumber(75));
  expect(mid2).toBe(mid1);
  expect(refMid2).toBe(refMid1);
  expect(String(mid1)).toBe(String(refMid1));

  // Mutate `.d` on an intermediate cell (130, 75) and verify extending the table to (131, 75) sees it.
  const expectedBigNumber: unknown = Reflect.get(expected, 'BigNumber');
  expect(typeof expectedBigNumber).toBe('function');
  if (typeof expectedBigNumber !== 'function') {
    throw new Error('Expected oracle BigNumber constructor');
  }
  const edge = actual.stirlingS2(actual.bignumber(130), actual.bignumber(75));
  const refEdge = expected.stirlingS2(expected.bignumber(130), expected.bignumber(75));
  expect(edge).toBeInstanceOf(actual.BigNumber);
  expect(refEdge).toBeInstanceOf(expectedBigNumber);
  if (!(edge instanceof actual.BigNumber) || !(refEdge instanceof expectedBigNumber)) {
    throw new Error('Expected BigNumber instances from stirlingS2(130, 75)');
  }
  const digits: unknown = Reflect.get(edge, 'd');
  const refDigits: unknown = Reflect.get(refEdge, 'd');
  expect(Array.isArray(digits)).toBe(true);
  expect(Array.isArray(refDigits)).toBe(true);
  if (!Array.isArray(digits) || !Array.isArray(refDigits)) {
    throw new Error('Expected BigNumber digit arrays on stirlingS2(130, 75)');
  }
  expect(typeof digits[0]).toBe('number');
  expect(typeof refDigits[0]).toBe('number');
  digits[0] = (typeof digits[0] === 'number' ? digits[0] : 0) + 1;
  refDigits[0] = (typeof refDigits[0] === 'number' ? refDigits[0] : 0) + 1;

  expect(actual.stirlingS2(actual.bignumber(130), actual.bignumber(75))).toBe(edge);
  expect(expected.stirlingS2(expected.bignumber(130), expected.bignumber(75))).toBe(refEdge);
  expect(String(actual.stirlingS2(actual.bignumber(131), actual.bignumber(75)))).toBe(
    String(expected.stirlingS2(expected.bignumber(131), expected.bignumber(75)))
  );

  // Mutate a cell returned BEFORE a precision change, then extend the table AFTER config({ precision }) changes.
  const preChange = actual.stirlingS2(actual.bignumber(131), actual.bignumber(76));
  const refPreChange = expected.stirlingS2(expected.bignumber(131), expected.bignumber(76));
  expect(preChange).toBeInstanceOf(actual.BigNumber);
  expect(refPreChange).toBeInstanceOf(expectedBigNumber);
  if (!(preChange instanceof actual.BigNumber) || !(refPreChange instanceof expectedBigNumber)) {
    throw new Error('Expected BigNumber instances from stirlingS2(131, 76)');
  }
  const preDigits: unknown = Reflect.get(preChange, 'd');
  const refPreDigits: unknown = Reflect.get(refPreChange, 'd');
  expect(Array.isArray(preDigits)).toBe(true);
  expect(Array.isArray(refPreDigits)).toBe(true);
  if (!Array.isArray(preDigits) || !Array.isArray(refPreDigits)) {
    throw new Error('Expected BigNumber digit arrays on stirlingS2(131, 76)');
  }
  expect(typeof preDigits[0]).toBe('number');
  expect(typeof refPreDigits[0]).toBe('number');
  preDigits[0] = (typeof preDigits[0] === 'number' ? preDigits[0] : 0) + 1;
  refPreDigits[0] = (typeof refPreDigits[0] === 'number' ? refPreDigits[0] : 0) + 1;

  actual.config({ precision: 24 });
  expected.config({ precision: 24 });

  expect(actual.stirlingS2(actual.bignumber(131), actual.bignumber(76))).toBe(preChange);
  expect(expected.stirlingS2(expected.bignumber(131), expected.bignumber(76))).toBe(refPreChange);
  expect(String(actual.stirlingS2(actual.bignumber(132), actual.bignumber(76)))).toBe(
    String(expected.stirlingS2(expected.bignumber(132), expected.bignumber(76)))
  );
});

it('matches mathjs on S(599, 499) @ precision 64, rounding modes, and maxE overflow', () => {
  const actual64 = compat.create(compat.all, { precision: 64 });
  const expected64 = oracle.create(oracle.all, { precision: 64 });
  expect(String(actual64.stirlingS2(actual64.bignumber(599), actual64.bignumber(499)))).toBe(
    String(expected64.stirlingS2(expected64.bignumber(599), expected64.bignumber(499)))
  );

  for (const rounding of [0, 1, 4, 5, 6]) {
    for (const precision of [5, 7, 14, 21]) {
      const actual = compat.create(compat.all, { precision });
      const expected = oracle.create(oracle.all, { precision });
      actual.BigNumber.config({ rounding });
      const expectedBN: unknown = Reflect.get(expected, 'BigNumber');
      if (typeof expectedBN === 'function' && 'config' in expectedBN) {
        const configFn: unknown = Reflect.get(expectedBN, 'config');
        if (typeof configFn === 'function') {
          configFn.call(expectedBN, { rounding });
        }
      }
      expect(String(actual.stirlingS2(actual.bignumber(40), actual.bignumber(18)))).toBe(
        String(expected.stirlingS2(expected.bignumber(40), expected.bignumber(18)))
      );
    }
  }

  const actualInf = compat.create(compat.all, { precision: 12 });
  const expectedInf = oracle.create(oracle.all, { precision: 12 });
  actualInf.BigNumber.config({ maxE: 20 });
  const expectedInfBN: unknown = Reflect.get(expectedInf, 'BigNumber');
  if (typeof expectedInfBN === 'function' && 'config' in expectedInfBN) {
    const configFn: unknown = Reflect.get(expectedInfBN, 'config');
    if (typeof configFn === 'function') {
      configFn.call(expectedInfBN, { maxE: 20 });
    }
  }
  expect(String(actualInf.stirlingS2(actualInf.bignumber(40), actualInf.bignumber(18)))).toBe(
    String(expectedInf.stirlingS2(expectedInf.bignumber(40), expectedInf.bignumber(18)))
  );
});

it('matches mathjs when a mutated live cell produces a cached zero read on the compact fast path', () => {
  const actual = compat.create(compat.all, { precision: 64 });
  const expected = oracle.create(oracle.all, { precision: 64 });

  const actualCell = actual.stirlingS2(actual.bignumber(3), actual.bignumber(1));
  const expectedCell = expected.stirlingS2(expected.bignumber(3), expected.bignumber(1));

  if (typeof actualCell === 'object' && actualCell !== null && 'd' in actualCell) {
    Reflect.set(actualCell, 'd', [0]);
  }
  if (typeof expectedCell === 'object' && expectedCell !== null && 'd' in expectedCell) {
    Reflect.set(expectedCell, 'd', [0]);
  }

  // Row 4 computes S(4, 1) = 1 * 0 + 0 = 0 via the live-cell fallback and stores it non-live.
  // Row 5 reads non-live S(4, 1) = 0 on the compact fast path; mathjs returns 0 (e = 0), not NaN (e = -Infinity).
  const actualNext = actual.stirlingS2(actual.bignumber(5), actual.bignumber(1));
  const expectedNext = expected.stirlingS2(expected.bignumber(5), expected.bignumber(1));

  expect(String(actualNext)).toBe(String(expectedNext));
  if (
    typeof actualNext === 'object' &&
    actualNext !== null &&
    'e' in actualNext &&
    typeof expectedNext === 'object' &&
    expectedNext !== null &&
    'e' in expectedNext
  ) {
    expect(actualNext.e).toBe(expectedNext.e);
  }
});
