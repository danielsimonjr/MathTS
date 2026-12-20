import { describe, expect, it } from 'vitest';
import {
  countNumberLeaves,
  foldNumberLeaves,
  orderedSquaredDeviations,
  productNumberLeaves,
  sumNumberLeaves,
} from '../../src/ordered-reductions.js';

describe('ordered statistics', () => {
  it('uses the first leaf and visits nested arrays in input order', () => {
    expect(productNumberLeaves([[], [-0], 2])).toBe(-0);
    expect(productNumberLeaves([[-0], -2])).toBe(0);
    expect(sumNumberLeaves([1e16, [1], -1e16])).toBe(0);
  });

  it('signals overflow and underflow to the caller', () => {
    expect(orderedSquaredDeviations([1, 2, 3])).toBe(2);
    expect(orderedSquaredDeviations([1e200, -1e200])).toBeUndefined();
    expect(orderedSquaredDeviations([1e-200, -1e-200])).toBeUndefined();
  });
});

describe('countNumberLeaves', () => {
  it('counts numbers through nested arrays, including empty levels', () => {
    expect(countNumberLeaves([])).toBe(0);
    expect(countNumberLeaves([1, 2, 3])).toBe(3);
    expect(countNumberLeaves([1, [2, [3, 4]], [], [5]])).toBe(5);
  });

  it('returns -1 when a leaf is not a number, at any depth', () => {
    expect(countNumberLeaves([1, '2'])).toBe(-1);
    expect(countNumberLeaves([1, [2, [null]]])).toBe(-1);
    expect(countNumberLeaves([[1], undefined])).toBe(-1);
  });
});

describe('ordered leaf folds on nested and mixed input', () => {
  it('sums nested arrays in input order and keeps the empty sum at 0', () => {
    expect(sumNumberLeaves([[1, 2], [3]])).toBe(6);
    expect(sumNumberLeaves([])).toBe(0);
    expect(sumNumberLeaves([[], []])).toBe(0);
  });

  it('multiplies nested arrays in input order and keeps the empty product at 1', () => {
    expect(productNumberLeaves([[2, 3], [4]])).toBe(24);
    expect(productNumberLeaves([])).toBe(1);
  });

  it('falls back to the nested walk when a flat prefix meets a nested item', () => {
    expect(sumNumberLeaves([1, 2, [3, 4]])).toBe(10);
    expect(productNumberLeaves([2, 3, [4]])).toBe(24);
    expect(foldNumberLeaves([1, [2, 3]], (a, b) => a - b)).toBe(-4);
  });
});

describe('orderedSquaredDeviations edge inputs', () => {
  it('returns undefined for empty input and for a difference that is a subnormal square', () => {
    expect(orderedSquaredDeviations([])).toBeUndefined();
    expect(orderedSquaredDeviations([0, 1e-200])).toBeUndefined();
  });

  it('returns 0 for equal values, where every difference is exactly zero', () => {
    expect(orderedSquaredDeviations([5, 5, 5])).toBe(0);
  });
});
