/**
 * The functions package publishes the fit and likelihood functions of #1687. Their values are
 * tested in `statistics/tests/stat-1687`; the numbers here are closed forms.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as S from '../../../statistics/src/index.js';

describe('exports of #1687', () => {
  const block = [
    'betafit betalike binofit bootci copulafit evfit evlike explike exponentialFit gamfit gamlike',
    'gevfit gevlike gpfit gplike lognfit lognlike nbinfit normfit normlike paramci poissfit raylfit',
    'unifit wblfit wbllike',
  ]
    .join(' ')
    .split(' ');

  it('are functions here and in the statistics package', () => {
    expect(block).toHaveLength(26);
    for (const name of block) {
      expect(typeof (F as Record<string, unknown>)[name], name).toBe('function');
      expect(typeof (S as Record<string, unknown>)[name], name).toBe('function');
    }
  });

  it('keeps expfit as the exponential curve fit', () => {
    expect(F.expfit).not.toBe(F.exponentialFit);
    expect(F.exponentialFit([1, 2, 3, 2])[0]).toBe(2);
  });

  it('has a gamma fit that gammaDist takes in both forms', () => {
    const data = [1.2, 2.4, 0.8, 3.1, 1.9, 2.2, 1.5, 2.8, 1.1, 2.0];
    const { shape, scale, rate } = F.fitDistribution('gamma', data).params;
    // The likelihood equations give shape * scale = 1.9, the mean of the data.
    expect(F.gammaDist(shape, rate).mean).toBeCloseTo(1.9, 12);
    expect(F.gammaDist(shape, { scale }).mean).toBeCloseTo(1.9, 12);
    const [[a, b]] = F.gamfit(data);
    expect(F.gammaDist(a, { scale: b }).mean).toBeCloseTo(1.9, 12);
  });

  it('give the closed forms', () => {
    expect(F.normlike([0, 1], [0])[0]).toBeCloseTo(Math.log(2 * Math.PI) / 2, 14);
    expect(F.unifit([1, 2, 5], 0.125)[1]).toEqual([
      [-3, 5],
      [1, 9],
    ]);
    // The upper limit after no success in n trials is 1 - (alpha / 2)^(1/n).
    expect(F.binofit(0, 10)[1][1]).toBeCloseTo(1 - 0.025 ** 0.1, 14);
  });
});
