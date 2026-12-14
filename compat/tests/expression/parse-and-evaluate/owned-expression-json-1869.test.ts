import { describe, expect, it } from 'vitest';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { parse as nativeParse } from '@danielsimonjr/mathts-functions';
import { ResultSet as NativeResultSet } from '@danielsimonjr/mathts-expression';
import { all as oracleAll, create as createOracle } from 'mathjs';
import { all, bignumber, create, ResultSet } from '../../../src/index.js';

describe('serialization of shim-owned expression nodes', () => {
  it('uses MathJS tags for parsed, cloned and revived nodes under a native write key', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const previousKey = getJsonTypeKey();
    setJsonTypeKey('mathts');
    try {
      const expression = 'f(x) = a[1] ? { b: 2 } : (3:4)';
      const node = math.parse(expression);
      const expected = JSON.stringify(oracle.parse(expression));
      const text = JSON.stringify(node);
      expect(text).toBe(expected);
      expect(JSON.stringify(node.cloneDeep())).toBe(expected);
      const roundTrip = JSON.parse(text, math.reviver) as typeof node;
      expect(roundTrip).toBeInstanceOf(math.FunctionAssignmentNode);
      expect(JSON.stringify(roundTrip)).toBe(expected);
      expect(JSON.stringify(nativeParse(expression))).toContain(
        '"mathts":"FunctionAssignmentNode"'
      );
      expect(getJsonTypeKey()).toBe('mathts');
    } finally {
      setJsonTypeKey(previousKey);
    }
  });
});

it('keeps the shim tag for constructed, evaluated and revived result sets', () => {
  const math = create(all);
  const oracle = createOracle(oracleAll);
  const previousKey = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const expression = '1\n2';
    const expected = JSON.stringify(oracle.evaluate(expression));
    expect(math.ResultSet.name).toBe('ResultSet');
    expect(JSON.stringify(new ResultSet([1, 2]))).toBe(expected);
    expect(JSON.stringify(math.evaluate(expression))).toBe(expected);
    const evaluateSafe = math.evaluateWithOptions as (
      text: string,
      scope: Record<string, unknown>,
      options: { safe: true }
    ) => unknown;
    expect(JSON.stringify(evaluateSafe(expression, {}, { safe: true }))).toBe(expected);
    const revived = JSON.parse(expected, math.reviver);
    expect(revived).toBeInstanceOf(math.ResultSet);
    expect(JSON.stringify(revived)).toBe(expected);
    expect(JSON.stringify(new NativeResultSet([1, 2]))).toContain('"mathts":"ResultSet"');
    expect(getJsonTypeKey()).toBe('mathts');
  } finally {
    setJsonTypeKey(previousKey);
  }
});

describe('serialization of shim-owned decimals', () => {
  it('preserves the MathJS type key across named and instance entry points', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const previousKey = getJsonTypeKey();
    setJsonTypeKey('mathts');
    try {
      const value = '2.500000000000000000001';
      const expected = JSON.stringify(oracle.bignumber(value));
      expect(JSON.stringify(bignumber(value))).toBe(expected);
      expect(JSON.stringify(math.bignumber(value))).toBe(expected);
      expect(JSON.stringify(JSON.parse(expected, math.reviver))).toBe(expected);
      expect(JSON.stringify(new BigNumber(value))).toContain('"mathts":"BigNumber"');
      expect(getJsonTypeKey()).toBe('mathts');
    } finally {
      setJsonTypeKey(previousKey);
    }
  });
});
