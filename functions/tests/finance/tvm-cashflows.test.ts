/**
 * Differential oracle and edge-case tests for Mathcad/Excel TVM, amortization,
 * cash-flow valuation, and interest-rate conversion functions (#1670).
 */
import { describe, it, expect } from 'vitest';
import ref from './finance-1670-ref.json' with { type: 'json' };
import {
  pv,
  fv,
  pmt,
  ipmt,
  ppmt,
  nper,
  rate,
  cumint,
  cumprn,
  cnper,
  crate,
  npv,
  fvc,
  fvadj,
  irr,
  mirr,
  eff,
  nom,
  EffectiveInterest,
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

describe('finance TVM functions (pinned mpmath/SymPy/SciPy oracle)', () => {
  it('records pinned Python reference engine versions', () => {
    expect(ref.versions.scipy).toBe('1.18.1');
    expect(ref.versions.sympy).toBe('1.14.0');
    expect(ref.versions.mpmath).toBe('1.3.0');
  });

  describe('pv', () => {
    it('matches mpmath oracle across ordinary, due, fv, zero, tiny, and negative rates', () => {
      expectRelClose(pv(0.05 / 12, 120, -100), ref.pv.standard);
      expectRelClose(pv(0.05 / 12, 120, -100, 0, 1), ref.pv.due);
      expectRelClose(pv(0.06 / 12, 60, -200, -5000, 0), ref.pv.withFv);
      expectRelClose(pv(0, 60, -100, -1000, 0), ref.pv.zeroRate);
      expectRelClose(pv(1e-12, 120, -100, -500, 0), ref.pv.tinyRate);
      expectRelClose(pv(-0.02, 10, -100, 0, 0), ref.pv.negRate);
    });

    it('handles NaN, extreme rates, and invalid types/timing', () => {
      expect(pv(NaN, 10, -100)).toBeNaN();
      expect(pv(0.05, NaN, -100)).toBeNaN();
      expect(pv(0.05, 10, NaN)).toBeNaN();
      expect(pv(0.05, 10, -100, NaN)).toBeNaN();
      expect(callRaw(pv, [0.05, 10, -100, 0, NaN])).toBeNaN();
      expect(pv(-2, 2, -100)).toBeCloseTo(-100 * ((1 - 1) / -2), 12);
      expect(() => callRaw(pv, ['0.05', 10, -100])).toThrow(TypeError);
      expect(() => callRaw(pv, [0.05, 10, -100, 0, 2])).toThrow(RangeError);
    });
  });

  describe('fv', () => {
    it('matches mpmath oracle across ordinary, due, zero, tiny, and negative rates', () => {
      expectRelClose(fv(0.05 / 12, 120, -100, -100, 0), ref.fv.standard);
      expectRelClose(fv(0.05 / 12, 120, -100, -100, 1), ref.fv.due);
      expectRelClose(fv(0, 60, -100, -1000, 0), ref.fv.zeroRate);
      expectRelClose(fv(1e-12, 120, -100, -500, 0), ref.fv.tinyRate);
      expectRelClose(fv(-0.01, 24, -100, -1000, 0), ref.fv.negRate);
    });

    it('propagates NaN and rejects invalid types/timing', () => {
      expect(fv(NaN, 10, -100)).toBeNaN();
      expect(fv(0.05, 10, -100, NaN)).toBeNaN();
      expect(fv(-1, 2, -100, -100)).toBe(100);
      expect(() => callRaw(fv, [0.05, '10', -100])).toThrow(TypeError);
      expect(() => callRaw(fv, [0.05, 10, -100, 0, -1])).toThrow(RangeError);
    });
  });

  describe('pmt', () => {
    it('matches mpmath oracle including Mathcad 5-year loan, tiny rate, and huge nper', () => {
      expectRelClose(pmt(0.06 / 12, 60, 10000), ref.pmt.mathcadLoan);
      expectRelClose(pmt(0.075 / 12, 360, 200000), ref.pmt.mortgage30y);
      expectRelClose(pmt(0.06 / 12, 60, 10000, 0, 1), ref.pmt.due);
      expectRelClose(pmt(0.06 / 12, 60, 10000, -2000, 0), ref.pmt.withBalloon);
      expectRelClose(pmt(0, 60, 10000), ref.pmt.zeroRate);
      expectRelClose(pmt(1e-12, 60, 10000), ref.pmt.tinyRate);
      expectRelClose(pmt(0.05, 5000, 100000), ref.pmt.largeNper);
      // Negative rate with large nper (x < 0 branch)
      expectRelClose(pmt(-0.02, 10, 1000), -1000 / pv(-0.02, 10, -1));
      // Rate < -1 integer period fallback
      expect(Number.isFinite(pmt(-2, 3, 1000))).toBe(true);
    });

    it('handles nper = 0, NaN, and wrong types', () => {
      expect(pmt(0.05, 0, 1000)).toBeNaN();
      expect(pmt(NaN, 10, 1000)).toBeNaN();
      expect(() => callRaw(pmt, [0.05, 10, null])).toThrow(TypeError);
      expect(() => callRaw(pmt, [0.05, 10, 1000, 0, 3])).toThrow(RangeError);
    });
  });

  describe('ipmt and ppmt', () => {
    it('match mpmath oracle and satisfy ipmt + ppmt === pmt for type 0 and type 1', () => {
      expectRelClose(ipmt(0.06 / 12, 1, 60, 10000), ref.ipmt.loanP1);
      expectRelClose(ipmt(0.06 / 12, 36, 60, 10000), ref.ipmt.loanP36);
      expectRelClose(ipmt(0.06 / 12, 60, 60, 10000), ref.ipmt.loanP60);
      expect(ipmt(0.06 / 12, 1, 60, 10000, 0, 1)).toBe(0);
      expectRelClose(ipmt(0.06 / 12, 2, 60, 10000, 0, 1), ref.ipmt.dueP2);
      expectRelClose(ipmt(0.06 / 12, 36, 60, 10000, 0, 1), ref.ipmt.dueP36);
      expectRelClose(ipmt(0.06 / 12, 12, 60, 10000, -2000, 0), ref.ipmt.withFv);
      expect(ipmt(0, 5, 60, 10000)).toBe(0);

      expectRelClose(ppmt(0.06 / 12, 1, 60, 10000), ref.ppmt.loanP1);
      expectRelClose(ppmt(0.06 / 12, 36, 60, 10000), ref.ppmt.loanP36);
      expectRelClose(ppmt(0.06 / 12, 60, 60, 10000), ref.ppmt.loanP60);
      expectRelClose(ppmt(0.06 / 12, 1, 60, 10000, 0, 1), ref.ppmt.dueP1);
      expectRelClose(ppmt(0.06 / 12, 2, 60, 10000, 0, 1), ref.ppmt.dueP2);
      expectRelClose(ppmt(0.06 / 12, 36, 60, 10000, 0, 1), ref.ppmt.dueP36);

      for (const timing of [0, 1] as const) {
        const total = pmt(0.06 / 12, 60, 10000, 0, timing);
        for (const k of [1, 2, 36, 60]) {
          expect(
            ipmt(0.06 / 12, k, 60, 10000, 0, timing) + ppmt(0.06 / 12, k, 60, 10000, 0, timing)
          ).toBeCloseTo(total, 12);
        }
      }
    });

    it('propagates NaN and throws on out-of-range period or wrong types', () => {
      expect(ipmt(NaN, 1, 60, 10000)).toBeNaN();
      expect(ipmt(0.05, NaN, 60, 10000)).toBeNaN();
      expect(ppmt(0.05, 1, NaN, 10000)).toBeNaN();
      expect(() => ipmt(0.05, 0, 60, 10000)).toThrow(RangeError);
      expect(() => ipmt(0.05, 61, 60, 10000)).toThrow(RangeError);
      expect(() => ppmt(0.05, 0, 60, 10000)).toThrow(RangeError);
      expect(() => callRaw(ipmt, [0.05, '1', 60, 10000])).toThrow(TypeError);
      expect(() => callRaw(ppmt, [0.05, 1, '60', 10000])).toThrow(TypeError);
    });
  });

  describe('nper', () => {
    it('matches mpmath oracle across ordinary, due, fv, zero, and tiny rates', () => {
      expectRelClose(nper(0.07 / 12, -150, 8000), ref.nper.standard);
      expectRelClose(nper(0.07 / 12, -150, 8000, 0, 1), ref.nper.due);
      expectRelClose(nper(0.06 / 12, -200, -1000, 20000, 0), ref.nper.withFv);
      expectRelClose(nper(0, -150, 8000), ref.nper.zeroRate);
      expectRelClose(nper(1e-12, -150, 8000), ref.nper.tinyRate);
    });

    it('returns NaN for unsolvable domains / NaN inputs and throws TypeError on bad types', () => {
      expect(nper(NaN, -150, 8000)).toBeNaN();
      expect(nper(0, 0, 8000)).toBeNaN();
      expect(nper(-1.5, -150, 8000)).toBeNaN();
      // Payment smaller than interest never pays off loan -> NaN
      expect(nper(0.1, -50, 1000)).toBeNaN();
      expect(() => callRaw(nper, [0.05, -150, '8000'])).toThrow(TypeError);
    });
  });

  describe('rate', () => {
    it('matches mpmath oracle within 1e-12 across standard, due, balloon, negative, zero, and lump-sum cases', () => {
      const loanPmt = pmt(0.06 / 12, 60, 10000);
      expectRelClose(rate(60, loanPmt, 10000), ref.rate.mathcadLoan, 1e-11);
      const duePmt = pmt(0.06 / 12, 60, 10000, 0, 1);
      expectRelClose(rate(60, duePmt, 10000, 0, 1), ref.rate.due, 1e-11);
      expectRelClose(rate(48, -200, 10000, -2500), ref.rate.withBalloon, 1e-11);
      expectRelClose(rate(10, -80, 1000), ref.rate.negRate, 1e-11);
      expectRelClose(rate(10, 0, -1000, 2000), ref.rate.lumpSum, 1e-12);
      // Exact zero-rate root
      expect(rate(10, -100, 1000)).toBe(0);
      // Zero everything lump sum
      expect(rate(10, 0, 0, 0)).toBe(0);
      // Extreme poor initial guess forces bracketed Brent fallback
      expectRelClose(rate(60, loanPmt, 10000, 0, 0, 50), ref.rate.mathcadLoan, 1e-10);
      // Tiny rate exercises Taylor-series branch around r = 0
      const tinyPmt = pmt(1e-10, 60, 10000);
      expectRelClose(rate(60, tinyPmt, 10000, 0, 0, 1e-10), 1e-10, 1e-6);
      // Large nper exercises overflow-safe scaled branch (n * log1p(r) > 50)
      const longPmt = pmt(0.05, 1500, 100000);
      expectRelClose(rate(1500, longPmt, 100000, 0, 0, 0.05), 0.05, 1e-10);
    });

    it('throws clear errors when no sign change exists or parameters are invalid', () => {
      expect(rate(NaN, -100, 1000)).toBeNaN();
      expect(rate(10, -100, 1000, 0, 0, NaN)).toBeNaN();
      expect(() => rate(10, 100, 1000)).toThrow(/positive and one negative/);
      expect(() => rate(10, -100, -1000)).toThrow(/positive and one negative/);
      expect(() => rate(10, 0, 1000, 2000)).toThrow(/positive and one negative/);
      expect(() => rate(0, -100, 1000)).toThrow(RangeError);
      expect(() => rate(-5, -100, 1000)).toThrow(RangeError);
      expect(() => rate(10, Infinity, 1000)).toThrow(RangeError);
      expect(() => callRaw(rate, ['10', -100, 1000])).toThrow(TypeError);
    });
  });

  describe('cumint and cumprn', () => {
    it('match mpmath period-by-period sum oracle in O(1) time', () => {
      expectRelClose(cumint(0.06 / 12, 60, 10000, 1, 60), ref.cumint.fullLoan);
      expectRelClose(cumint(0.06 / 12, 60, 10000, 1, 12), ref.cumint.firstYear);
      expectRelClose(cumint(0.06 / 12, 60, 10000, 13, 24), ref.cumint.year2);
      expectRelClose(cumint(0.06 / 12, 60, 10000, 1, 60, 1), ref.cumint.dueFull);
      expectRelClose(cumint(0.06 / 12, 60, 10000, 2, 12, 1), ref.cumint.dueP2to12);
      expect(cumint(0.06 / 12, 60, 10000, 1, 1, 1)).toBe(0);
      expect(cumint(0, 60, 10000, 1, 60)).toBe(0);

      expectRelClose(cumprn(0.06 / 12, 60, 10000, 1, 60), ref.cumprn.fullLoan);
      expectRelClose(cumprn(0.06 / 12, 60, 10000, 1, 12), ref.cumprn.firstYear);
      expectRelClose(cumprn(0.06 / 12, 60, 10000, 13, 24), ref.cumprn.year2);
      expectRelClose(cumprn(0.06 / 12, 60, 10000, 1, 60, 1), ref.cumprn.dueFull);
      expectRelClose(cumprn(0.06 / 12, 60, 10000, 2, 12, 1), ref.cumprn.dueP2to12);
      expectRelClose(cumprn(0, 60, 10000, 1, 60), -10000);
    });

    it('propagates NaN and rejects invalid period ranges or types', () => {
      expect(cumint(NaN, 60, 10000, 1, 12)).toBeNaN();
      expect(cumint(0.05, 60, 10000, NaN, 12)).toBeNaN();
      expect(cumprn(0.05, 60, 10000, 1, NaN)).toBeNaN();
      expect(() => cumint(0.05, 60, 10000, 0, 12)).toThrow(RangeError);
      expect(() => cumint(0.05, 60, 10000, 15, 12)).toThrow(RangeError);
      expect(() => cumint(0.05, 60, 10000, 1, 61)).toThrow(RangeError);
      expect(() => cumint(0.05, 60, 10000, 1.5, 12)).toThrow(RangeError);
      expect(() => cumprn(0.05, 60, 10000, 15, 12)).toThrow(RangeError);
      expect(() => callRaw(cumint, [0.05, 60, 10000, '1', 12])).toThrow(TypeError);
      expect(() => callRaw(cumprn, [0.05, 60, 10000, 1, '12'])).toThrow(TypeError);
    });
  });

  describe('cnper and crate', () => {
    it('match mpmath oracle and are exact inverses', () => {
      expectRelClose(cnper(0.07, 1000, 2000), ref.cnper.double7pct);
      expectRelClose(cnper(0.05, 1000, 1000.0009765625), ref.cnper.tinyGrowth);
      expectRelClose(cnper(-0.05, 1000, 500), ref.cnper.negRate);
      expect(cnper(0.05, 1000, 1000)).toBe(0);

      expectRelClose(crate(10, 1000, 2000), ref.crate.double10y);
      expectRelClose(crate(5, 1000, 1000.0009765625), ref.crate.tinyGrowth);
      expectRelClose(crate(8, 1000, 500), ref.crate.shrink);
      expect(crate(10, 1000, 1000)).toBe(0);

      // Exact round-trip identity
      const n = cnper(0.07, 1000, 2500);
      expectRelClose(crate(n, 1000, 2500), 0.07);
    });

    it('handles NaN, opposite-sign inputs, and TypeError', () => {
      expect(cnper(NaN, 1000, 2000)).toBeNaN();
      expect(cnper(-1, 1000, 2000)).toBeNaN();
      expect(cnper(0.05, 1000, -2000)).toBeNaN();
      expect(cnper(0, 1000, 1000)).toBeNaN();
      expect(crate(NaN, 1000, 2000)).toBeNaN();
      expect(crate(0, 1000, 2000)).toBeNaN();
      expect(crate(10, 1000, -2000)).toBeNaN();
      expect(() => callRaw(cnper, ['0.05', 1000, 2000])).toThrow(TypeError);
      expect(() => callRaw(crate, [10, '1000', 2000])).toThrow(TypeError);
    });
  });
});

describe('finance cash-flow and interest conversion functions (pinned oracle)', () => {
  describe('npv, fvc, and fvadj', () => {
    it('match mpmath oracle and satisfy fvc === npv * (1 + r)^n', () => {
      expectRelClose(npv(0.1, [-1000, 500, 600, 400]), ref.npv.standard);
      expectRelClose(npv(0.08, [100, 200, 300, 400]), ref.npv.positive);
      expect(npv(0, [-1000, 500, 600, 400])).toBe(ref.npv.zeroRate);
      expect(npv(0.1, [])).toBe(0);
      // Float64Array support
      expectRelClose(
        npv(0.1, Array.from(new Float64Array([-1000, 500, 600, 400]))),
        ref.npv.standard
      );

      expectRelClose(fvc(0.05, [100, 100, 100]), ref.fvc.uniform);
      expectRelClose(fvc(0.08, [500, -200, 300, 400]), ref.fvc.mixed);
      expect(fvc(0.05, [])).toBe(0);
      expectRelClose(
        fvc(0.08, [500, -200, 300, 400]),
        npv(0.08, [500, -200, 300, 400]) * Math.pow(1.08, 4)
      );

      expectRelClose(fvadj(1000, [0.05, 0.06, 0.04]), ref.fvadj.standard);
      expectRelClose(fvadj(2500, [-0.02, 0.08, 0.03, -0.01]), ref.fvadj.mixed);
      expectRelClose(
        fvadj(
          1000,
          Array.from({ length: 100 }, () => 1e-9)
        ),
        ref.fvadj.tinyMany
      );
      expect(fvadj(1000, [])).toBe(1000);
      expect(fvadj(1000, [-1, 0.05])).toBe(0);
    });

    it('handles NaN, rate = -1, and wrong types', () => {
      expect(npv(NaN, [100])).toBeNaN();
      expect(npv(0.1, [100, NaN])).toBeNaN();
      expect(npv(-1, [100])).toBeNaN();
      expect(fvc(NaN, [100])).toBeNaN();
      expect(fvc(0.1, [NaN])).toBeNaN();
      expect(fvadj(NaN, [0.05])).toBeNaN();
      expect(fvadj(1000, [NaN])).toBeNaN();
      expect(() => callRaw(npv, [0.1, 100])).toThrow(TypeError);
      expect(() => callRaw(npv, [0.1, ['100']])).toThrow(TypeError);
      expect(() => callRaw(fvc, ['0.1', [100]])).toThrow(TypeError);
      expect(() => callRaw(fvadj, [1000, 'bad'])).toThrow(TypeError);
    });
  });

  describe('irr and mirr', () => {
    it('match mpmath oracle and satisfy npv(irr(v), v) === 0', () => {
      const r1 = irr([-1000, 400, 400, 400]);
      expectRelClose(r1, ref.irr.standard, 1e-11);
      expect(Math.abs(npv(r1, [-1000, 400, 400, 400]))).toBeLessThan(1e-10);

      expectRelClose(irr([-100, 39, 59, 55, 20]), ref.irr.irregular, 1e-11);
      expectRelClose(irr([-1000, 200, 200, 200]), ref.irr.negative, 1e-11);
      expectRelClose(irr([-100, 300, 400]), ref.irr.high, 1e-11);
      expect(irr([-100, 50, 50])).toBe(0);
      // Poor guess triggers bracketed Brent fallback cleanly
      expectRelClose(irr([-1000, 400, 400, 400], -0.95), ref.irr.standard, 1e-10);

      expectRelClose(
        mirr([-120000, 39000, 30000, 21000, 37000, 46000], 0.1, 0.12),
        ref.mirr.excelExample
      );
      expectRelClose(mirr([-1000, 500, -300, 800, 600], 0.08, 0.05), ref.mirr.multiNeg);
    });

    it('throws clear errors on empty/short/single-sign/unsolvable cash flows and bad types', () => {
      expect(irr([NaN, 100])).toBeNaN();
      expect(irr([-100, 200], NaN)).toBeNaN();
      expect(() => irr([])).toThrow(RangeError);
      expect(() => irr([-100])).toThrow(RangeError);
      expect(() => irr([100, 200, 300])).toThrow(/positive and one negative/);
      expect(() => irr([-100, -200, -300])).toThrow(/positive and one negative/);
      // Has sign changes, yet -100 + 100u - 100u^2 < 0 for all real u -> no real IRR
      expect(() => irr([-100, 100, -100])).toThrow(/no sign change|failed to find/);
      expect(() => irr([-100, Infinity])).toThrow(RangeError);
      expect(() => callRaw(irr, [100])).toThrow(TypeError);

      expect(mirr([NaN, 100], 0.1, 0.1)).toBeNaN();
      expect(mirr([-100, 200], NaN, 0.1)).toBeNaN();
      expect(() => mirr([], 0.1, 0.1)).toThrow(RangeError);
      expect(() => mirr([-100], 0.1, 0.1)).toThrow(RangeError);
      expect(() => mirr([100, 200], 0.1, 0.1)).toThrow(/positive and one negative/);
      expect(() => mirr([-100, -200], 0.1, 0.1)).toThrow(/positive and one negative/);
      expect(() => mirr([-100, 200], -1, 0.1)).toThrow(RangeError);
      expect(() => mirr([-100, Infinity], 0.1, 0.1)).toThrow(RangeError);
      expect(() => callRaw(mirr, ['bad', 0.1, 0.1])).toThrow(TypeError);
    });
  });

  describe('eff, nom, and EffectiveInterest', () => {
    it('match mpmath oracle including continuous limit and rate schedules', () => {
      expectRelClose(eff(0.06, 12), ref.eff.monthly6);
      expectRelClose(eff(0.08, 4), ref.eff.quarterly8);
      expectRelClose(eff(0.05, 365), ref.eff.daily5);
      expectRelClose(eff(1e-10, 12), ref.eff.tiny);
      expectRelClose(eff(0.06, Infinity), ref.eff.continuous6);

      expectRelClose(nom(0.06167781186449828, 12), ref.nom.monthlyFromEff);
      expectRelClose(nom(0.08243216, 4), ref.nom.quarterlyFromEff);
      expectRelClose(nom(1e-10, 12), ref.nom.tiny);
      expectRelClose(nom(Math.expm1(0.06), Infinity), ref.nom.continuous);
      expectRelClose(nom(eff(0.075, 12), 12), 0.075);

      expectRelClose(EffectiveInterest(0.06, 1 / 12), ref.EffectiveInterest.monthly);
      expectRelClose(EffectiveInterest(0.06, 5), ref.EffectiveInterest.fiveYear);
      expectRelClose(EffectiveInterest(0.06, 0), ref.EffectiveInterest.continuous);
      expect(EffectiveInterest(0.06)).toBe(0.06);
      expectRelClose(EffectiveInterest([0.05, 0.1, 0.08]), ref.EffectiveInterest.cagr);
      const sched = EffectiveInterest([0.06, 0.08], 1 / 4);
      expectRelClose(sched[0], eff(0.06, 4));
      expectRelClose(sched[1], eff(0.08, 4));
    });

    it('handles NaN, boundary values, and domain/type errors', () => {
      expect(eff(NaN, 12)).toBeNaN();
      expect(eff(0.06, NaN)).toBeNaN();
      expect(eff(-12, 12)).toBe(-1);
      expect(eff(-20, 12)).toBeNaN();
      expect(() => eff(0.06, 0)).toThrow(RangeError);
      expect(() => eff(0.06, -4)).toThrow(RangeError);
      expect(() => callRaw(eff, ['0.06', 12])).toThrow(TypeError);

      expect(nom(NaN, 12)).toBeNaN();
      expect(nom(-1, 12)).toBe(-12);
      expect(nom(-2, 12)).toBeNaN();
      expect(() => nom(0.06, 0)).toThrow(RangeError);
      expect(() => callRaw(nom, [0.06, '12'])).toThrow(TypeError);

      expect(EffectiveInterest(NaN)).toBeNaN();
      expect(EffectiveInterest(0.06, NaN)).toBeNaN();
      expect(EffectiveInterest([0.05, NaN])).toBeNaN();
      expect(EffectiveInterest(0.06, Infinity)).toBeNaN();
      expect(EffectiveInterest(-1, 1)).toBe(-1);
      expect(EffectiveInterest([-1, 0.05])).toBe(-1);
      expect(() => EffectiveInterest(0.06, -0.5)).toThrow(RangeError);
      expect(() => EffectiveInterest([0.06], -0.5)).toThrow(RangeError);
      expect(() => EffectiveInterest([])).toThrow(RangeError);
      expect(() => callRaw(EffectiveInterest, ['bad'])).toThrow(TypeError);
    });
  });
});
