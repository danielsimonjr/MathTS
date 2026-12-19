import type { Scalar } from '../../src/types/interfaces.js';

/** Only valueOf can supply a number. Fail if arithmetic relies on other methods. */
export function testScalar(value: number): Scalar {
  function unexpected(): never {
    throw new Error('Expected scalar coercion through valueOf');
  }
  return {
    type: 'TestScalar',
    valueOf: () => value,
    toJSON: unexpected,
    toString: unexpected,
    add: unexpected,
    subtract: unexpected,
    multiply: unexpected,
    divide: unexpected,
    negate: unexpected,
    abs: unexpected,
  };
}
