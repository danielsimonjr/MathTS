/**
 * Differential oracle and edge-case tests for Wolfram finance and actuarial functions:
 * Annuity, AnnuityDue, Cashflow, TimeValue, FinancialBond, FinancialDerivative,
 * BusinessDayQ, DayCount, and MortalityData (#1670).
 */
import { describe, it, expect } from 'vitest';
import ref from './finance-1670-ref.json' with { type: 'json' };
import {
  Annuity,
  AnnuityDue,
  Cashflow,
  TimeValue,
  EffectiveInterest,
  FinancialBond,
  FinancialDerivative,
  BusinessDayQ,
  DayCount,
  MortalityData,
} from '../../src/index.js';

function expectRelClose(actual: number, expected: number, relTol = 1e-12): void {
  if (expected === 0) {
    expect(Math.abs(actual)).toBeLessThanOrEqual(relTol);
    return;
  }
  const relErr = Math.abs(actual - expected) / Math.abs(expected);
  expect(relErr).toBeLessThanOrEqual(relTol);
}

function callRaw(fn: (...args: never[]) => unknown, args: readonly unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

describe('Wolfram Annuity, AnnuityDue, Cashflow, and TimeValue', () => {
  it('evaluates scalar lump sums, ordinary annuities, annuities due, and perpetuities against mpmath/SymPy oracle', () => {
    expectRelClose(TimeValue(100, 0.06, 5), ref.TimeValue.lumpSum5y);
    expectRelClose(TimeValue(Annuity(1000, 10), 0.06, 0), ref.TimeValue.annuityPV);
    expectRelClose(TimeValue(Annuity(1000, 10), 0.06, 10), ref.TimeValue.annuityFV);
    expectRelClose(TimeValue(Annuity(100, 5), 0.08, 2.5), ref.TimeValue.annuityMid25);
    expectRelClose(TimeValue(Annuity(500, 10, 0.5), 0.06, 0), ref.TimeValue.annuitySemiannual);
    expectRelClose(
      TimeValue(Annuity(100, Infinity, 0.5), 0.05, 0),
      ref.TimeValue.annuityPerpetuity
    );

    expectRelClose(TimeValue(AnnuityDue(1000, 10), 0.06, 0), ref.TimeValue.annuityDuePV);
    // Wolfram identity: TimeValue[Annuity[1000, 10], 0.06, {0, -1}] === TimeValue[AnnuityDue[1000, 10], 0.06, 0]
    expectRelClose(TimeValue(Annuity(1000, 10), 0.06, [0, -1]), ref.TimeValue.annuityDuePV);
    expectRelClose(
      TimeValue(AnnuityDue(1000, 7), EffectiveInterest(0.08, 0.25), -5),
      ref.TimeValue.annuityDueDelayed
    );
    expectRelClose(
      TimeValue(AnnuityDue(1, Infinity, 0.5), 0.05, 0),
      ref.TimeValue.annuityDuePerpetuityHalf
    );
  });

  it('evaluates continuous annuities, functional payments, boundary payments, rate schedules, and force of interest', () => {
    expectRelClose(TimeValue(Annuity(100, 10, 0), 0.06, 0), ref.TimeValue.continuousAnnuity);
    expectRelClose(
      TimeValue(
        Annuity((u) => 100 * (1 + 0.02 * u), 5, 0),
        0.06,
        0
      ),
      ref.TimeValue.functionalContinuous,
      1e-11
    );
    expectRelClose(
      TimeValue(1000, (u) => 0.04 + 0.01 * u, 5),
      ref.TimeValue.forceOfInterest,
      1e-11
    );
    expectRelClose(TimeValue(1000, [0.04, 0.05, 0.06], 3), ref.TimeValue.rateSchedule);
    expectRelClose(TimeValue(Cashflow([-1000, 600, 600]), 0.08, 0), ref.TimeValue.cashflowSchedule);

    // Zero rate discrete & continuous annuities
    expect(TimeValue(Annuity(100, 5), 0, 0)).toBe(500);
    expect(TimeValue(Annuity(100, 5, 0), 0, 0)).toBe(500);
    expect(TimeValue(Annuity(100, Infinity, 0), 0.05, 0)).toBeCloseTo(100 / Math.log(1.05), 11);

    // Annuity with boundary payments matches bond present value
    const bondAsAnnuity = Annuity([28.75, [0, 1000]], 10, 0.5);
    const effYield = EffectiveInterest(0.05, 0.5);
    const bondPrice = FinancialBond(
      { faceValue: 1000, coupon: 0.0575, maturity: 10, couponInterval: 0.5 },
      { interestRate: 0.05, settlement: 0 }
    );
    expectRelClose(TimeValue(bondAsAnnuity, effYield, 0), bondPrice, 1e-11);

    // Discrete functional annuity + rate schedule evaluation
    const growing = Annuity((t) => 100 * t, 3, 1);
    const manualGrowing = 100 / 1.05 + 200 / (1.05 * 1.06) + 300 / (1.05 * 1.06 * 1.07);
    expectRelClose(TimeValue(growing, [0.05, 0.06, 0.07], 0), manualGrowing, 1e-11);
  });

  it('expands Annuity/AnnuityDue to Cashflow and handles date-based Cashflow', () => {
    const cf = Cashflow(Annuity([100, [50, 500]], 3, 1));
    expect(cf.kind).toBe('Cashflow');
    expect(cf.flows.length).toBe(5);
    expectRelClose(TimeValue(cf, 0.06, 0), TimeValue(Annuity([100, [50, 500]], 3, 1), 0.06, 0));

    const cfDue = Cashflow(AnnuityDue(100, 3, 1));
    expect(cfDue.flows.map((e) => e.time)).toEqual([0, 1, 2]);
    expectRelClose(TimeValue(cfDue, 0.06, 0), TimeValue(AnnuityDue(100, 3, 1), 0.06, 0));

    const dateCf = Cashflow([
      ['2025-01-01', -1000],
      ['2026-01-01', 1060],
    ]);
    expectRelClose(TimeValue(dateCf, 0.06, '2025-01-01'), 0, 1e-12);
  });

  it('validates types and domains cleanly', () => {
    expect(TimeValue(NaN, 0.05, 1)).toBeNaN();
    expect(TimeValue(100, NaN, 1)).toBeNaN();
    expect(TimeValue(100, -2, 1)).toBeNaN();
    expect(() => Annuity(-1, -5)).toThrow(RangeError);
    expect(() => Annuity(100, 5, -1)).toThrow(RangeError);
    expect(() => Cashflow(Annuity(100, Infinity))).toThrow(RangeError);
    expect(() => Cashflow(Annuity(100, 5, 0))).toThrow(RangeError);
    expect(() => TimeValue(100, [], 1)).toThrow(RangeError);
    expect(() => callRaw(Annuity, ['bad', 5])).toThrow(TypeError);
    expect(() => callRaw(Cashflow, [42])).toThrow(TypeError);
    expect(() => callRaw(TimeValue, ['bad', 0.05])).toThrow(TypeError);
    expect(() => callRaw(TimeValue, [100, 'bad'])).toThrow(TypeError);
  });
});

describe('Wolfram FinancialBond', () => {
  it('matches mpmath oracle for annual, semiannual between coupons, zero-coupon, and consol bonds', () => {
    const annual = FinancialBond(
      { faceValue: 1000, coupon: 0.0575, maturity: 30 },
      { interestRate: 0.06, settlement: 0 },
      'All'
    );
    expectRelClose(annual.cleanPrice, ref.FinancialBond.annual30y.cleanPrice);
    expectRelClose(annual.dirtyPrice, ref.FinancialBond.annual30y.dirtyPrice);
    expect(annual.accruedInterest).toBe(0);
    expectRelClose(annual.macaulayDuration, ref.FinancialBond.annual30y.macaulayDuration);
    expectRelClose(annual.modifiedDuration, ref.FinancialBond.annual30y.modifiedDuration);
    expectRelClose(annual.convexity, ref.FinancialBond.annual30y.convexity);

    // Semiannual bond 9 months after issue (mid-coupon period)
    const semi = FinancialBond(
      { faceValue: 1000, coupon: 0.0575, maturity: 10, couponInterval: 0.5 },
      { interestRate: 0.05, settlement: 9 / 12 },
      'All'
    );
    expectRelClose(semi.cleanPrice, ref.FinancialBond.semiannualBetweenCoupons.cleanPrice);
    expectRelClose(semi.dirtyPrice, ref.FinancialBond.semiannualBetweenCoupons.dirtyPrice);
    expectRelClose(
      semi.accruedInterest,
      ref.FinancialBond.semiannualBetweenCoupons.accruedInterest
    );
    expectRelClose(
      semi.macaulayDuration,
      ref.FinancialBond.semiannualBetweenCoupons.macaulayDuration
    );
    expectRelClose(
      semi.modifiedDuration,
      ref.FinancialBond.semiannualBetweenCoupons.modifiedDuration
    );
    expectRelClose(semi.convexity, ref.FinancialBond.semiannualBetweenCoupons.convexity);

    // Zero-coupon bond: Macaulay duration equals maturity exactly
    const zcb = FinancialBond(
      { faceValue: 1000, coupon: 0, maturity: 5 },
      { interestRate: 0.04 },
      'All'
    );
    expectRelClose(zcb.cleanPrice, ref.FinancialBond.zeroCoupon5y.cleanPrice);
    expectRelClose(zcb.macaulayDuration, 5);
    expect(zcb.accruedInterest).toBe(0);

    // Perpetual consol bond
    const consol = FinancialBond(
      { faceValue: 1000, coupon: 0.05, maturity: Infinity },
      { interestRate: 0.04 },
      'All'
    );
    expectRelClose(consol.price, ref.FinancialBond.consol.price);
    expectRelClose(consol.modifiedDuration, ref.FinancialBond.consol.modifiedDuration);
    expectRelClose(consol.convexity, ref.FinancialBond.consol.convexity);
  });

  it('recovers YieldToMaturity accurately and supports date-based maturity/settlement', () => {
    const clean = FinancialBond(
      { faceValue: 1000, coupon: 0.0575, maturity: 10, couponInterval: 0.5 },
      { interestRate: 0.05, settlement: 9 / 12 },
      'CleanPrice'
    );
    const ytm = FinancialBond(
      { faceValue: 1000, coupon: 0.0575, maturity: 10, couponInterval: 0.5 },
      { price: clean, settlement: 9 / 12 },
      'YieldToMaturity'
    );
    expectRelClose(ytm, 0.05, 1e-11);

    // Individual property queries
    expect(
      FinancialBond(
        { faceValue: 1000, coupon: 0.04, maturity: '2030-12-31', couponInterval: 0.25 },
        { interestRate: 0.06, settlement: '2025-12-31' }
      )
    ).toBeGreaterThan(850);
    expect(
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: 5 },
        { interestRate: 0.05, settlement: 5 }
      )
    ).toBe(1000);
  });

  it('handles NaN and validates invalid inputs', () => {
    expect(
      FinancialBond({ faceValue: NaN, coupon: 0.05, maturity: 10 }, { interestRate: 0.05 })
    ).toBeNaN();
    expect(
      FinancialBond({ faceValue: 1000, coupon: 0.05, maturity: 10 }, { interestRate: NaN })
    ).toBeNaN();
    expect(() =>
      FinancialBond({ faceValue: -100, coupon: 0.05, maturity: 10 }, { interestRate: 0.05 })
    ).toThrow(RangeError);
    expect(() =>
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: 5 },
        { interestRate: 0.05, settlement: 6 }
      )
    ).toThrow(RangeError);
    expect(() => callRaw(FinancialBond, [null, {}])).toThrow(TypeError);
    expect(() =>
      callRaw(FinancialBond, [
        { faceValue: 1000, coupon: 0.05, maturity: 5 },
        { interestRate: 0.05 },
        'NotAProperty',
      ])
    ).toThrow(RangeError);
  });
});

describe('Wolfram FinancialDerivative', () => {
  it('matches SciPy Black-Scholes-Merton prices and all 5 Greeks for European calls and puts', () => {
    const callATM = FinancialDerivative(
      ['European', 'Call'],
      { strikePrice: 100, expiration: 1 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.2 },
      'All'
    );
    const putATM = FinancialDerivative(
      ['European', 'Put'],
      { strikePrice: 100, expiration: 1 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.2 },
      'All'
    );

    for (const key of ['value', 'delta', 'gamma', 'theta', 'vega', 'rho'] as const) {
      expectRelClose(callATM[key], ref.FinancialDerivative.euroCallATM[key], 1e-12);
      expectRelClose(putATM[key], ref.FinancialDerivative.euroPutATM[key], 1e-12);
    }

    // Put-call parity: C - P === S - K * exp(-rT)
    expectRelClose(callATM.value - putATM.value, 100 - 100 * Math.exp(-0.05), 1e-13);

    // Continuous dividend yield q = 0.02
    const callDiv = FinancialDerivative(
      { type: 'Call', exercise: 'European' },
      { strikePrice: 100, expiration: 0.5 },
      { currentPrice: 110, interestRate: 0.04, volatility: 0.25, dividend: 0.02 },
      'All'
    );
    const putDiv = FinancialDerivative(
      { type: 'Put', exercise: 'European' },
      { strikePrice: 100, expiration: 0.5 },
      { currentPrice: 90, interestRate: 0.04, volatility: 0.25, dividend: 0.02 },
      'All'
    );
    for (const key of ['value', 'delta', 'gamma', 'theta', 'vega', 'rho'] as const) {
      expectRelClose(callDiv[key], ref.FinancialDerivative.euroCallDiv[key], 1e-12);
      expectRelClose(putDiv[key], ref.FinancialDerivative.euroPutDiv[key], 1e-12);
    }

    // Multi-property tuple output
    const tuple = FinancialDerivative(
      ['European', 'Call'],
      { strikePrice: 100, expiration: 1 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.2 },
      ['Value', 'Delta', 'Gamma', 'Vega', 'Theta', 'Rho']
    );
    expectRelClose(tuple[0], callATM.value);
    expectRelClose(tuple[1], callATM.delta);
    expectRelClose(tuple[2], callATM.gamma);
  });

  it('prices American options with early exercise premium, digital options, and implied volatility', () => {
    const amPut = FinancialDerivative(
      ['American', 'Put'],
      { strikePrice: 105, expiration: 1, steps: 200 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.25 }
    );
    const euPut = FinancialDerivative(
      ['European', 'Put'],
      { strikePrice: 105, expiration: 1 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.25 }
    );
    expectRelClose(amPut, ref.FinancialDerivative.americanPut200, 1e-11);
    expect(amPut).toBeGreaterThan(euPut);

    // American Call with dividend > European Call with dividend
    const amCallDiv = FinancialDerivative(
      ['American', 'Call'],
      { strikePrice: 100, expiration: 1, steps: 200 },
      { currentPrice: 105, interestRate: 0.05, volatility: 0.25, dividend: 0.06 }
    );
    expectRelClose(amCallDiv, ref.FinancialDerivative.americanCallDiv200, 1e-11);

    // American Greeks sanity check
    const amGreeks = FinancialDerivative(
      ['American', 'Put'],
      { strikePrice: 105, expiration: 1, steps: 200 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.25 },
      'Greeks'
    );
    expect(amGreeks.delta).toBeLessThan(0);
    expect(amGreeks.gamma).toBeGreaterThan(0);
    expect(amGreeks.vega).toBeGreaterThan(0);

    // European CashOrNothing digital call
    const digCall = FinancialDerivative(
      ['CashOrNothing', 'European', 'Call'],
      { strikePrice: 100, expiration: 1 },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.2 }
    );
    expectRelClose(digCall, ref.FinancialDerivative.digitalCall, 1e-12);

    // Implied volatility round-trip
    const iv = FinancialDerivative(
      ['European', 'Call'],
      { strikePrice: 100, expiration: 1 },
      {
        currentPrice: 100,
        interestRate: 0.05,
        optionPrice: ref.FinancialDerivative.euroCallATM.value,
      },
      'ImpliedVolatility'
    );
    expectRelClose(iv, 0.2, 1e-10);

    // Zero expiration & zero volatility edge cases
    expect(
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: 100, expiration: 0 },
        { currentPrice: 110, interestRate: 0.05, volatility: 0.2 }
      )
    ).toBe(10);
    expectRelClose(
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: 100, expiration: 1 },
        { currentPrice: 100, interestRate: 0.05, volatility: 0 }
      ),
      100 - 100 * Math.exp(-0.05)
    );
  });

  it('handles NaN and validates invalid contract/market inputs', () => {
    expect(
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: 100, expiration: 1 },
        { currentPrice: NaN, interestRate: 0.05, volatility: 0.2 }
      )
    ).toBeNaN();
    expect(() =>
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: -10, expiration: 1 },
        { currentPrice: 100, interestRate: 0.05, volatility: 0.2 }
      )
    ).toThrow(RangeError);
    expect(() =>
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: 100, expiration: 1 },
        { currentPrice: 100, interestRate: 0.05, volatility: -0.2 }
      )
    ).toThrow(RangeError);
    expect(() =>
      FinancialDerivative(
        ['European', 'Call'],
        { strikePrice: 100, expiration: 1 },
        { currentPrice: 100, interestRate: 0.05, optionPrice: 200 },
        'ImpliedVolatility'
      )
    ).toThrow(/no-arbitrage/);
    expect(() => callRaw(FinancialDerivative, ['bad', {}, {}])).toThrow(TypeError);
  });
});

describe('Wolfram BusinessDayQ and DayCount', () => {
  it('identifies weekends and holidays across US, NYSE, UK, TARGET, and custom calendars', () => {
    // 2024-07-04 Thursday: US Independence Day
    expect(BusinessDayQ('2024-07-04')).toBe(false);
    expect(BusinessDayQ('2024-07-05')).toBe(true);
    expect(BusinessDayQ([2024, 7, 6])).toBe(false); // Saturday
    expect(BusinessDayQ(new Date(Date.UTC(2024, 6, 7)))).toBe(false); // Sunday
    // 2021-12-31 Friday: observed New Year's Day 2022 (Jan 1, 2022 was Saturday)
    expect(BusinessDayQ('2021-12-31')).toBe(false);
    // 2024-03-29 Good Friday: NYSE holiday, NOT US Federal holiday
    expect(BusinessDayQ('2024-03-29', { calendar: 'NYSE' })).toBe(false);
    expect(BusinessDayQ('2024-03-29', { calendar: 'US' })).toBe(true);
    // Columbus Day 2024-10-14: US Federal holiday, NOT NYSE holiday
    expect(BusinessDayQ('2024-10-14', { calendar: 'US' })).toBe(false);
    expect(BusinessDayQ('2024-10-14', { calendar: 'NYSE' })).toBe(true);
    // TARGET2 Labour Day May 1
    expect(BusinessDayQ('2024-05-01', { calendar: 'TARGET' })).toBe(false);
    // UK Easter Monday 2024-04-01
    expect(BusinessDayQ('2024-04-01', { calendar: 'UK' })).toBe(false);
    // Custom weekend (Friday/Saturday) and custom holiday
    expect(BusinessDayQ('2024-07-07', { calendar: 'None', weekendDays: [5, 6] })).toBe(true);
    expect(BusinessDayQ('2024-07-05', { calendar: 'None', holidays: ['2024-07-05'] })).toBe(false);
  });

  it('computes ACT/ACT, ACT/360, ACT/365, 30/360 US, 30E/360, and Wolfram day counts accurately', () => {
    expect(DayCount('2024-01-01', '2024-07-01')).toBe(182);
    expect(DayCount('2024-07-01', '2024-01-01')).toBe(-182);
    expectRelClose(DayCount('2024-01-01', '2024-07-01', 'ACT/ACT'), ref.DayCount.actActLeap);
    expectRelClose(DayCount('2024-07-01', '2025-07-01', 'ACT/ACT'), ref.DayCount.actActSpan);
    expectRelClose(DayCount('2024-01-01', '2024-07-01', 'ACT/360'), ref.DayCount.act360);
    expectRelClose(DayCount('2024-01-01', '2024-07-01', 'ACT/365'), ref.DayCount.act365);

    // 30/360 US vs 30E/360 differences
    expectRelClose(DayCount('2024-01-01', '2024-07-01', '30/360 US'), 0.5);
    expectRelClose(DayCount('2024-01-31', '2024-03-31', '30/360 US'), 60 / 360);
    // 2025-01-15 to 2025-03-31: US keeps d2 = 31 (since d1 = 15 < 30 -> 76/360), EU caps d2 = 30 (75/360)
    expectRelClose(DayCount('2025-01-15', '2025-03-31', '30/360 US'), 76 / 360);
    expectRelClose(DayCount('2025-01-15', '2025-03-31', '30E/360'), 75 / 360);
    // Antisymmetry check
    expectRelClose(DayCount('2025-07-01', '2024-07-01', 'ACT/ACT'), -ref.DayCount.actActSpan);

    // Wolfram day-type counts over (2024-07-01, 2024-07-08]:
    // Tue 2, Wed 3, Thu 4 (US holiday), Fri 5, Sat 6, Sun 7, Mon 8
    expect(DayCount('2024-07-01', '2024-07-08', 'BusinessDay')).toBe(4);
    expect(DayCount('2024-07-01', '2024-07-08', 'Holiday')).toBe(1);
    expect(DayCount('2024-07-01', '2024-07-08', 'Weekday')).toBe(5);
    expect(DayCount('2024-07-01', '2024-07-08', 'Weekend')).toBe(2);
    expect(DayCount('2024-07-01', '2024-07-08', 'Monday')).toBe(1);
    expect(DayCount('2024-07-01', '2024-07-08', 'NonBusinessDay')).toBe(3);
  });

  it('rejects invalid dates, calendars, and argument types', () => {
    expect(() => callRaw(BusinessDayQ, [12345])).toThrow(TypeError);
    expect(() => BusinessDayQ('2025-02-30')).toThrow(RangeError);
    expect(() => BusinessDayQ(new Date(NaN))).toThrow(RangeError);
    expect(() => callRaw(BusinessDayQ, ['2024-07-04', { calendar: 'Mars' }])).toThrow(RangeError);
    expect(() => callRaw(DayCount, [123, '2024-07-01'])).toThrow(TypeError);
    expect(() => callRaw(DayCount, ['2024-01-01', '2024-07-01', 'BAD/CONV'])).toThrow(RangeError);
  });
});

describe('Wolfram MortalityData', () => {
  it('exposes metadata and matches pinned US life-table and Gompertz-Makeham SciPy oracle', () => {
    expect(MortalityData('Tables')).toContain('UnitedStates');
    expect(MortalityData('Tables')).toContain('GompertzMakeham');
    expect(MortalityData('Properties')).toContain('RemainingLifeExpectancy');

    const m65 = MortalityData({ age: 65, gender: 'Male' });
    expectRelClose(m65.deathProbability, ref.MortalityData.usMale65.q);
    expectRelClose(m65.survivors, ref.MortalityData.usMale65.l);
    expectRelClose(m65.deaths, ref.MortalityData.usMale65.d);
    expectRelClose(m65.remainingLifeExpectancy, ref.MortalityData.usMale65.e);
    expectRelClose(m65.deathRate, ref.MortalityData.usMale65.deathRate);
    expectRelClose(m65.survivalProbability + m65.deathProbability, 1);

    // Multi-year conditional survival from 65 to 80
    const p65to80 = MortalityData(
      { age: 65, gender: 'Male', targetAge: 80 },
      'SurvivalProbabilityPast'
    );
    expectRelClose(p65to80, ref.MortalityData.usMale65.survTo80);
    expectRelClose(
      MortalityData({ age: 65, gender: 'Male', targetAge: 80 }, 'DeathProbabilityBefore'),
      1 - ref.MortalityData.usMale65.survTo80
    );

    // Female & Total tables
    expectRelClose(
      MortalityData({ age: 65, gender: 'Female' }, 'RemainingLifeExpectancy'),
      ref.MortalityData.usFemale65.e
    );
    expectRelClose(
      MortalityData({ age: 0, gender: 'Total' }, 'LifeExpectancy'),
      ref.MortalityData.usTotal0.e
    );

    // Analytical Gompertz-Makeham matches SciPy quad life expectancy to < 1e-11
    const gm40 = MortalityData({ age: 40, table: 'GompertzMakeham' });
    expectRelClose(gm40.mortalityForce, ref.MortalityData.gm40.mu);
    expectRelClose(gm40.survivalProbability, ref.MortalityData.gm40.p1);
    expectRelClose(gm40.remainingLifeExpectancy, ref.MortalityData.gm40.e, 1e-11);
    expectRelClose(
      MortalityData({ age: 40, table: 'GompertzMakeham', targetAge: 60 }, 'SurvivalProbability'),
      ref.MortalityData.gm40.p20
    );

    const gm65 = MortalityData({ age: 65, table: 'GompertzMakeham' });
    expectRelClose(gm65.mortalityForce, ref.MortalityData.gm65.mu);
    expectRelClose(gm65.remainingLifeExpectancy, ref.MortalityData.gm65.e, 1e-11);

    // Functional curve properties (SurvivalFunction, CDF, PDF)
    const survFn = MortalityData({ age: 40, table: 'GompertzMakeham' }, 'SurvivalFunction');
    const cdfFn = MortalityData({ age: 40, table: 'GompertzMakeham' }, 'CDF');
    const pdfFn = MortalityData({ age: 40, table: 'GompertzMakeham' }, 'PDF');
    expect(survFn(0)).toBe(1);
    expectRelClose(survFn(20), ref.MortalityData.gm40.p20);
    expectRelClose(survFn(20) + cdfFn(20), 1);
    expect(pdfFn(10)).toBeGreaterThan(0);

    const usSurv = MortalityData({ age: 65, gender: 'Male' }, 'SurvivalFunction');
    const usCdf = MortalityData({ age: 65, gender: 'Male' }, 'CDF');
    const usPdf = MortalityData({ age: 65, gender: 'Male' }, 'PDF');
    expectRelClose(usSurv(15), ref.MortalityData.usMale65.survTo80);
    expectRelClose(usSurv(15) + usCdf(15), 1);
    expect(usPdf(5)).toBeGreaterThan(0);
  });

  it('handles NaN and validates invalid queries, ages, tables, and properties', () => {
    expect(MortalityData({ age: NaN }, 'DeathProbability')).toBeNaN();
    expect(MortalityData({ age: NaN }, 'All').deathProbability).toBeNaN();
    expect(MortalityData({ age: NaN }, 'SurvivalFunction')(5)).toBeNaN();
    expect(MortalityData('Countries')).toContain('UnitedStates');
    expect(MortalityData({ age: 40, gender: 'Any' }, 'DeathRate')).toBeGreaterThan(0);
    expect(MortalityData({ age: 40 }, 'MortalityForce')).toBeGreaterThan(0);
    expect(MortalityData({ age: 40 }, 'Survivors')).toBeGreaterThan(0);
    expect(MortalityData({ age: 40 }, 'Deaths')).toBeGreaterThan(0);
    expect(MortalityData({ age: 119 }, 'DeathProbability')).toBe(1);
    expect(MortalityData({ age: 119 }, 'MortalityForce')).toBe(Infinity);
    expect(MortalityData({ age: 65.5, gender: 'Female' }, 'SurvivalFunction')(10)).toBeGreaterThan(
      0
    );
    expect(MortalityData({ age: 65, gender: 'Female' }, 'SurvivalFunction')(0)).toBe(1);
    expect(MortalityData({ age: 65, gender: 'Female' }, 'SurvivalFunction')(80)).toBe(0);
    expect(MortalityData({ age: 65, gender: 'Female' }, 'CDF')(0)).toBe(0);
    expect(MortalityData({ age: 65, gender: 'Female' }, 'PDF')(-1)).toBe(0);
    expect(MortalityData({ age: 65, gender: 'Female' }, 'PDF')(80)).toBe(0);
    expect(
      MortalityData(
        { age: 40, table: 'GompertzMakeham', params: { A: 0.0005, B: 1e-5, c: 1.1 } },
        'MortalityForce'
      )
    ).toBeGreaterThan(0);
    expect(MortalityData({ age: 40, table: 'GompertzMakeham' }, 'CDF')(0)).toBe(0);
    expect(MortalityData({ age: 40, table: 'GompertzMakeham' }, 'PDF')(-1)).toBe(0);
    expect(() => MortalityData({ age: -1 })).toThrow(RangeError);
    expect(() => MortalityData({ age: 150 })).toThrow(RangeError);
    expect(() => MortalityData({ age: 50, targetAge: 40 })).toThrow(RangeError);
    expect(() => MortalityData({ age: 40, table: 'GompertzMakeham', params: { A: -1 } })).toThrow(
      RangeError
    );
    expect(() => MortalityData({ age: 40, table: 'GompertzMakeham', params: { B: 0 } })).toThrow(
      RangeError
    );
    expect(() => MortalityData({ age: 40, table: 'GompertzMakeham', params: { c: 0.9 } })).toThrow(
      RangeError
    );
    expect(() => callRaw(MortalityData, ['UnknownMeta'])).toThrow(RangeError);
    expect(() => callRaw(MortalityData, [42])).toThrow(TypeError);
    expect(() => callRaw(MortalityData, [{ age: 40, table: 'NoSuchTable' }])).toThrow(RangeError);
    expect(() => callRaw(MortalityData, [{ age: 40, gender: 'Other' }])).toThrow(RangeError);
    expect(() => callRaw(MortalityData, [{ age: 40 }, 'BadProp'])).toThrow(RangeError);
  });
});

describe('finance extended branch coverage (instruments, calendars, Wolfram TVM)', () => {
  it('covers FinancialBond individual properties, consol YTM, dirtyPrice YTM, and error branches', () => {
    const spec = { faceValue: 1000, coupon: 0.05, maturity: 10, couponInterval: 0.5 };
    const amb = { interestRate: 0.06, settlement: 0.25 };
    const all = FinancialBond(spec, amb, 'All');
    expect(FinancialBond(spec, amb, 'DirtyPrice')).toBeCloseTo(all.dirtyPrice, 12);
    expect(FinancialBond(spec, amb, 'AccruedInterest')).toBeCloseTo(all.accruedInterest, 12);
    expect(FinancialBond(spec, amb, 'Duration')).toBeCloseTo(all.macaulayDuration, 12);
    expect(FinancialBond(spec, amb, 'MacaulayDuration')).toBeCloseTo(all.macaulayDuration, 12);
    expect(FinancialBond(spec, amb, 'ModifiedDuration')).toBeCloseTo(all.modifiedDuration, 12);
    expect(FinancialBond(spec, amb, 'Convexity')).toBeCloseTo(all.convexity, 12);
    expect(FinancialBond(spec, amb, 'YieldToMaturity')).toBeCloseTo(0.06, 12);
    // Solve YTM from dirtyPrice
    expectRelClose(
      FinancialBond(spec, { dirtyPrice: all.dirtyPrice, settlement: 0.25 }, 'YieldToMaturity'),
      0.06,
      1e-11
    );
    // Consol YTM from price
    expectRelClose(
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: Infinity },
        { price: 1250 },
        'YieldToMaturity'
      ),
      0.04,
      1e-12
    );
    expect(
      FinancialBond({ faceValue: NaN, coupon: 0.05, maturity: 10 }, { interestRate: 0.05 }, 'All')
        .price
    ).toBeNaN();
    expect(
      FinancialBond({ faceValue: 1000, coupon: 0.05, maturity: 10 }, { interestRate: NaN }, 'All')
        .price
    ).toBeNaN();
    expect(() =>
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: 10, couponInterval: 0 },
        { interestRate: 0.05 }
      )
    ).toThrow(RangeError);
    expect(() =>
      FinancialBond({ faceValue: 1000, coupon: 0.05, maturity: Infinity }, { interestRate: 0 })
    ).toThrow(RangeError);
    expect(() =>
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: 5 },
        { price: 1000, settlement: 5 },
        'YieldToMaturity'
      )
    ).toThrow(RangeError);
    expect(() =>
      FinancialBond(
        { faceValue: 1000, coupon: 0.05, maturity: 5 },
        { price: -10 },
        'YieldToMaturity'
      )
    ).toThrow(RangeError);
    expect(() =>
      callRaw(FinancialBond, [
        { faceValue: 1000, coupon: 0.05, maturity: '2030-01-01' },
        { interestRate: 0.05, settlement: 0 },
      ])
    ).toThrow(TypeError);
  });

  it('covers FinancialDerivative properties, dates, digital puts, American edge cases, and validation', () => {
    const mkt = { currentPrice: 100, interestRate: 0.05, volatility: 0.2 };
    const prm = { strikePrice: 100, expiration: 1 };
    const all = FinancialDerivative(['European', 'Put'], prm, mkt, 'All');
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Price')).toBeCloseTo(all.value, 12);
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Delta')).toBeCloseTo(all.delta, 12);
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Gamma')).toBeCloseTo(all.gamma, 12);
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Theta')).toBeCloseTo(all.theta, 12);
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Vega')).toBeCloseTo(all.vega, 12);
    expect(FinancialDerivative(['European', 'Put'], prm, mkt, 'Rho')).toBeCloseTo(all.rho, 12);

    // Date-based expiration
    const dated = FinancialDerivative(
      ['European', 'Call'],
      { strikePrice: 100, expiration: '2026-01-01' },
      { currentPrice: 100, interestRate: 0.05, volatility: 0.2, valuationDate: '2025-01-01' }
    );
    expectRelClose(dated, ref.FinancialDerivative.euroCallATM.value, 1e-12);

    // CashOrNothing Put + T=0 + sigma=0
    const digPut = FinancialDerivative(['CashOrNothing', 'European', 'Put'], prm, mkt, 'All');
    expectRelClose(
      digPut.value + FinancialDerivative(['CashOrNothing', 'European', 'Call'], prm, mkt),
      Math.exp(-0.05),
      1e-12
    );
    expect(
      FinancialDerivative(
        ['CashOrNothing', 'European', 'Call'],
        { strikePrice: 100, expiration: 0 },
        { currentPrice: 105, interestRate: 0.05, volatility: 0.2 }
      )
    ).toBe(1);
    expect(
      FinancialDerivative(
        ['CashOrNothing', 'European', 'Put'],
        { strikePrice: 100, expiration: 1 },
        { currentPrice: 90, interestRate: 0.05, volatility: 0 }
      )
    ).toBeCloseTo(Math.exp(-0.05), 12);

    // American T=0 and sigma=0 early exercise
    expect(FinancialDerivative(['American', 'Put'], { strikePrice: 110, expiration: 0 }, mkt)).toBe(
      10
    );
    expect(
      FinancialDerivative(
        ['American', 'Put'],
        { strikePrice: 110, expiration: 1 },
        { currentPrice: 100, interestRate: 0.05, volatility: 0 }
      )
    ).toBe(10);

    // Put implied volatility + deep ITM Brent fallback
    expectRelClose(
      FinancialDerivative(
        ['European', 'Put'],
        prm,
        { currentPrice: 100, interestRate: 0.05, optionPrice: all.value },
        'ImpliedVolatility'
      ),
      0.2,
      1e-10
    );
    expect(
      FinancialDerivative(
        ['European', 'Call'],
        prm,
        { currentPrice: NaN, interestRate: 0.05, volatility: 0.2 },
        'All'
      ).value
    ).toBeNaN();
    expect(
      FinancialDerivative(
        ['European', 'Call'],
        prm,
        { currentPrice: NaN, interestRate: 0.05, volatility: 0.2 },
        ['Value', 'Delta']
      )[0]
    ).toBeNaN();
    expect(() => FinancialDerivative(['CashOrNothing', 'American', 'Call'], prm, mkt)).toThrow(
      RangeError
    );
    expect(() =>
      FinancialDerivative(['European', 'Call'], { strikePrice: 100, expiration: 1, steps: 1 }, mkt)
    ).toThrow(RangeError);
    expect(() => callRaw(FinancialDerivative, [['European'], prm, mkt])).toThrow(RangeError);
    expect(() =>
      callRaw(FinancialDerivative, [['European', 'Call'], prm, mkt, 'NoSuchGreek'])
    ).toThrow(RangeError);
  });

  it('covers calendar holiday rollovers across years and 30/360 EOM rules', () => {
    // UK Christmas weekend substitutes across Sat (2021), Sun (2022), Fri (2026), Wed (2024)
    expect(BusinessDayQ('2021-12-27', { calendar: 'UK' })).toBe(false);
    expect(BusinessDayQ('2021-12-28', { calendar: 'UK' })).toBe(false);
    expect(BusinessDayQ('2022-12-27', { calendar: 'UK' })).toBe(false);
    expect(BusinessDayQ('2026-12-28', { calendar: 'UK' })).toBe(false);
    expect(BusinessDayQ('2024-12-26', { calendar: 'UK' })).toBe(false);
    // 30/360 US Feb end-of-month rule (2024-02-29 to 2025-02-28 === 1.0)
    expectRelClose(DayCount('2024-02-29', '2025-02-28', '30/360 US'), 1.0);
    // NonHoliday and reverse-order day counts
    expect(DayCount('2024-07-01', '2024-07-08', 'NonHoliday')).toBe(6);
    expect(DayCount('2024-07-08', '2024-07-01', 'BusinessDay')).toBe(-4);
    expect(DayCount('2024-07-01', '2024-07-01', 'BusinessDay')).toBe(0);
    expect(() => callRaw(BusinessDayQ, ['2024-07-04', { weekendDays: [9] }])).toThrow(RangeError);
    expect(() => callRaw(BusinessDayQ, [[2024, 7]])).toThrow(RangeError);
  });

  it('covers Wolfram Cashflow Float64Array, rate schedules with negative/reverse time, and continuous force of interest', () => {
    const cfF64 = Cashflow(new Float64Array([-100, 60, 60]));
    expectRelClose(TimeValue(cfF64, 0.1, 0), -100 + 60 / 1.1 + 60 / 1.21);
    expectRelClose(
      TimeValue(Annuity(100, 3, 0), (_u) => 0.05, 0),
      TimeValue(Annuity(100, 3, 0), Math.expm1(0.05), 0),
      1e-11
    );
    expectRelClose(
      TimeValue(Annuity(100, 3, 1), [0.05, 0.06], 0),
      100 / 1.05 + 100 / (1.05 * 1.06) + 100 / (1.05 * 1.06 * 1.06),
      1e-11
    );
    expectRelClose(TimeValue(100, [0.05, 0.06], [-1, 0]), 100 / 1.05, 1e-11);
    expectRelClose(TimeValue(100, 0.05, ['2026-01-01', '2025-01-01']), 105, 1e-11);
    expect(TimeValue(Annuity(100, Infinity), 0, 0)).toBe(Infinity);
    expect(TimeValue(Annuity(100, Infinity, 0), 0, 0)).toBe(Infinity);
    expect(
      TimeValue(
        Annuity((t) => 10 * t, 3, 1),
        0.05,
        0
      )
    ).toBeCloseTo(10 / 1.05 + 20 / 1.05 ** 2 + 30 / 1.05 ** 3, 11);
  });
});
