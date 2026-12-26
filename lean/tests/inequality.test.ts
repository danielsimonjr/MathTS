import { describe, it, expect } from 'vitest';
import { encodeValue } from '../src/write/certificate.js';
import { toLeanInequality } from '../src/write/inequality.js';
import { toLeanEndpointEvidence } from '../src/write/endpoints.js';

const row = { numerator: 1n, denominator: 1n, polynomial: 'x' };
function cert(
  formula: string,
  result: boolean,
  extra: unknown,
  witness: Record<string, string> = {}
) {
  return {
    version: 1,
    kind: 'inequality',
    call: { fn: 'isAlways', args: [formula, { unknown: 'error' }], result },
    data: encodeValue(extra),
    witness,
  };
}
describe('rational bounds', () => {
  it('does not equate a condition or a string with a boolean answer', () => {
    const base = cert('x^2>=0', true, { rows: [row] });
    const withCall = (fn: string, args: unknown[], result: unknown) =>
      toLeanInequality({ ...base, call: { fn, args, result } });
    expect(withCall('Reduce', ['x^2>=0', 'x'], 'true')).toBeTruthy();
    expect(withCall('Reduce', ['x^2>=0', 'x'], true)).toBeNull();
    expect(withCall('Reduce', ['x^2>=0', 'x'], 'x>0')).toBeNull();
    expect(withCall('ForAll', [['x'], 'x^2>=0'], 'true')).toBeNull();
    expect(withCall('ForAll', [['y'], 'x^2>=0'], true)).toBeNull();
    expect(withCall('isAlways', ['x^2>=0'], true)).toBeNull();
  });
  it('requires positive shifts and nonnegative weights', () => {
    expect(toLeanInequality(cert('x^2>0', true, { rows: [row] }))).toBeNull();
    const shift = { numerator: 3n, denominator: 2n };
    expect(toLeanInequality(cert('x^2+3/2>0', true, { rows: [row], shift }))?.solution).toContain(
      'strict_shift'
    );
    expect(() =>
      toLeanInequality(cert('x^2>=0', true, { rows: [{ ...row, numerator: -1n }] }))
    ).toThrow();
    expect(toLeanInequality(cert('x^2 - 1>=0', true, null))).toBeNull();
  });
  it('binds factor symbols by name and retains nonzero guards', () => {
    const result = toLeanInequality(
      cert('y^2+x^2>=0', true, { rows: [row, { ...row, polynomial: 'y' }] })
    );
    expect(result?.solution).toContain('x1 * x1');
    expect(
      toLeanInequality(cert('x/x>=0', true, { rows: [{ ...row, polynomial: '1' }] }))
    ).toBeNull();
    expect(
      toLeanInequality(cert('x/x>=0', true, { rows: [{ ...row, polynomial: '1' }] }, { x: '2' }))
        ?.statement
    ).toContain('x0 ≠ 0');
  });
  it('states explicit positivity hypotheses', () => {
    expect(toLeanInequality(cert('x*y+x>0', true, { positive: ['x', 'y'] }))?.solution).toContain(
      'Rat.mul_pos'
    );
    expect(toLeanInequality(cert('x*y+x>0', true, { positive: ['x'] }))).toBeNull();
  });
  it('requires an exact counterexample and checks denominator validity', () => {
    expect(toLeanInequality(cert('x^2-1>=0', false, {}, { x: '1/3' }))?.statement).toContain('∃');
    expect(toLeanInequality(cert('(x^2-2)^2>0', false, {}, { x: '7/5' }))).toBeNull();
    expect(toLeanInequality(cert('x^2-1>=0', false, {}))).toBeNull();
    expect(() => toLeanInequality(cert('1/x>0', false, {}, { x: '0' }))).toThrow();
  });
});
describe('square-free endpoint evidence', () => {
  it('uses the right endpoint and excludes the left', () => {
    expect(toLeanEndpointEvidence([1, -2, 1], [0, 1])).toBeTruthy();
    expect(toLeanEndpointEvidence([1, -2, 1], [1, 2])).toBeNull();
    expect(toLeanEndpointEvidence([1, -2, 1], [0, 2])).toBeTruthy();
    expect(toLeanEndpointEvidence([1, -2, 1], [1, 1])).toBeNull();
  });
  it('makes no claim for a wide interval without sign change', () => {
    expect(toLeanEndpointEvidence([-1, 0, 1], [-2, 2])).toBeNull();
    expect(toLeanEndpointEvidence([0, 0, 0], [-1, 1])).toBeNull();
    expect(() => toLeanEndpointEvidence([0, 1], [0, Infinity])).toThrow();
  });
  it('decodes binary64 endpoints exactly', () => {
    expect(toLeanEndpointEvidence([0, 1], [-0.1, 1])?.statement).toContain('-3602879701896397');
  });
});
