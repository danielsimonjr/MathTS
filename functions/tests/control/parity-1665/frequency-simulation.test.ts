import { describe, it, expect } from 'vitest';
import {
  allmargin,
  bode,
  dbode,
  dfreqresp,
  dimpulse,
  dlsim,
  dlti,
  dstep,
  freqresp,
  freqs,
  impulse,
  initial,
  lsim,
  lsiminfo,
  lti,
  margin,
  ss,
  stateResponse,
  step,
  stepinfo,
  tf,
  zpk,
} from '../../../src/index.js';
import ref from './control-1665-ref.json' with { type: 'json' };

describe('frequency responses & margins: freqs, freqresp, dfreqresp, bode, dbode, allmargin, margin', () => {
  it('freqs, freqresp, and bode match SciPy 1.18.1', () => {
    const fr0 = freqs([2, 1], [1, 3, 2], ref.frequency.wCont);
    expect(fr0.w).toEqual(ref.frequency.freqs.w);
    for (let i = 0; i < fr0.H.length; i++) {
      expect(fr0.H[i].re).toBeCloseTo(ref.frequency.freqs.H[i].re, 12);
      expect(fr0.H[i].im).toBeCloseTo(ref.frequency.freqs.H[i].im, 12);
    }

    // Default frequency count
    const frDef = freqs([1], [1, 1]);
    expect(frDef.w.length).toBe(200);

    const sys = lti([1], [1, 0.5, 4]);
    const fr = freqresp(sys, ref.frequency.wCont);
    for (let i = 0; i < fr.H.length; i++) {
      expect(fr.H[i].re).toBeCloseTo(ref.frequency.freqresp.H[i].re, 12);
      expect(fr.H[i].im).toBeCloseTo(ref.frequency.freqresp.H[i].im, 12);
    }
    // Tuple input + state-space input agree
    const frSs = freqresp(sys.toSs(), ref.frequency.wCont);
    for (let i = 0; i < fr.H.length; i++) {
      expect(frSs.H[i].re).toBeCloseTo(fr.H[i].re, 10);
      expect(frSs.H[i].im).toBeCloseTo(fr.H[i].im, 10);
    }

    const bTf = bode(sys, ref.frequency.wCont);
    for (let i = 0; i < bTf.w.length; i++) {
      expect(bTf.mag[i]).toBeCloseTo(ref.frequency.bodeTf.mag[i], 11);
      expect(bTf.phase[i]).toBeCloseTo(ref.frequency.bodeTf.phase[i], 10);
    }

    const bZpk = bode(zpk([-1], [-2, -5], 10), ref.frequency.wCont);
    for (let i = 0; i < bZpk.w.length; i++) {
      expect(bZpk.mag[i]).toBeCloseTo(ref.frequency.bodeZpk.mag[i], 11);
      expect(bZpk.phase[i]).toBeCloseTo(ref.frequency.bodeZpk.phase[i], 10);
    }

    // Default bode grid (n = 100)
    const bDef = bode(sys);
    expect(bDef.w.length).toBe(100);
  });

  it('dfreqresp and dbode match SciPy 1.18.1 (including whole=true and rad/s scaling)', () => {
    const sysD = dlti([0.5, 0.1], [1, -0.8, 0.25], { dt: 0.1 });
    const dfr = dfreqresp(sysD, ref.frequency.wDisc);
    for (let i = 0; i < dfr.H.length; i++) {
      expect(dfr.H[i].re).toBeCloseTo(ref.frequency.dfreqresp.H[i].re, 12);
      expect(dfr.H[i].im).toBeCloseTo(ref.frequency.dfreqresp.H[i].im, 12);
    }

    const dfrWhole = dfreqresp(sysD, undefined, 8, true);
    expect(dfrWhole.w.length).toBe(8);
    for (let i = 0; i < 8; i++) {
      expect(dfrWhole.w[i]).toBeCloseTo(ref.frequency.dfreqrespWhole8.w[i], 12);
      expect(dfrWhole.H[i].re).toBeCloseTo(ref.frequency.dfreqrespWhole8.H[i].re, 12);
      expect(dfrWhole.H[i].im).toBeCloseTo(ref.frequency.dfreqrespWhole8.H[i].im, 12);
    }

    const db = dbode(sysD, ref.frequency.wDisc);
    for (let i = 0; i < db.w.length; i++) {
      expect(db.w[i]).toBeCloseTo(ref.frequency.dbode.w[i], 12);
      expect(db.mag[i]).toBeCloseTo(ref.frequency.dbode.mag[i], 11);
      expect(db.phase[i]).toBeCloseTo(ref.frequency.dbode.phase[i], 10);
    }

    // Discrete bode() accepts w in rad/s directly
    const bDisc = bode(sysD, ref.frequency.dbode.w);
    for (let i = 0; i < bDisc.w.length; i++) {
      expect(bDisc.mag[i]).toBeCloseTo(db.mag[i], 11);
      expect(bDisc.phase[i]).toBeCloseTo(db.phase[i], 10);
    }

    // Continuous vs discrete enforcement
    expect(() => freqresp(sysD)).toThrow(RangeError);
    expect(() => dfreqresp(tf([1], [1, 1]))).toThrow(RangeError);
    expect(() => dbode(tf([1], [1, 1]))).toThrow(RangeError);
  });

  it('allmargin and margin match SymPy exact closed-form crossovers (stable, unstable, integrator, discrete)', () => {
    // 1 / (s + 1)^3 -> GM = 8 at w = sqrt(3), no gain crossover
    const m1 = margin(tf([1], [1, 3, 3, 1]));
    expect(m1.gm).toBeCloseTo(ref.margins.thirdOrderUnit.gm, 11);
    expect(m1.wcg).toBeCloseTo(ref.margins.thirdOrderUnit.wcg, 11);
    expect(m1.gmDb).toBeCloseTo(20 * Math.log10(8), 11);
    expect(m1.pm).toBe(Number.POSITIVE_INFINITY);
    expect(Number.isNaN(m1.wcp)).toBe(true);
    expect(m1.stable).toBe(true);

    // 4 / (s + 1)^3 -> GM = 2, positive PM
    const m2 = margin(tf([4], [1, 3, 3, 1]));
    expect(m2.gm).toBeCloseTo(ref.margins.thirdOrderGain4.gm, 11);
    expect(m2.wcg).toBeCloseTo(ref.margins.thirdOrderGain4.wcg, 11);
    expect(m2.pm).toBeCloseTo(ref.margins.thirdOrderGain4.pm, 10);
    expect(m2.wcp).toBeCloseTo(ref.margins.thirdOrderGain4.wcp, 11);
    expect(m2.stable).toBe(true);

    // 10 / (s + 1)^3 -> unstable (GM = 0.8, negative PM)
    const m3 = margin(tf([10], [1, 3, 3, 1]));
    expect(m3.gm).toBeCloseTo(ref.margins.thirdOrderUnstable.gm, 11);
    expect(m3.pm).toBeCloseTo(ref.margins.thirdOrderUnstable.pm, 10);
    expect(m3.wcp).toBeCloseTo(ref.margins.thirdOrderUnstable.wcp, 11);
    expect(m3.stable).toBe(false);

    // Integrator plant 1 / (s * (s + 1)^2) -> GM = 2 at w = 1
    const allInt = allmargin(tf([1], [1, 2, 1, 0]));
    expect(allInt.gainMargin.length).toBe(1);
    expect(allInt.gainMargin[0]).toBeCloseTo(ref.margins.integratorPlant.gm, 11);
    expect(allInt.gmFrequency[0]).toBeCloseTo(ref.margins.integratorPlant.wcg, 11);
    expect(allInt.phaseMargin[0]).toBeCloseTo(ref.margins.integratorPlant.pm, 10);
    expect(allInt.pmFrequency[0]).toBeCloseTo(ref.margins.integratorPlant.wcp, 11);
    expect(allInt.delayMargin[0]).toBeCloseTo(
      (ref.margins.integratorPlant.pm * Math.PI) / 180 / ref.margins.integratorPlant.wcp,
      10
    );
    expect(allInt.stable).toBe(true);

    // Discrete-time margin: L(z) = 0.5 / (z - 0.5), dt = 0.1 -> Nyquist z=-1 gives L(-1) = -1/3 -> GM = 3 at w = pi/0.1
    const mDisc = margin(dlti([0.5], [1, -0.5], { dt: 0.1 }));
    expect(mDisc.gm).toBeCloseTo(3, 10);
    expect(mDisc.wcg).toBeCloseTo(Math.PI / 0.1, 10);
    expect(mDisc.stable).toBe(true);

    // Constant negative gain L(s) = -2 -> GM = 0.5 at w = 0
    const mConst = allmargin(tf(-2));
    expect(mConst.gainMargin[0]).toBeCloseTo(0.5, 12);
    expect(mConst.gmFrequency[0]).toBe(0);
  });
});

describe('time-domain simulation & metrics: step, impulse, initial, lsim, dstep, dimpulse, dlsim, stateResponse, stepinfo, lsiminfo', () => {
  it('step, impulse, and lsim (FOH & ZOH) match SciPy 1.18.1', () => {
    const sys = lti([1], [1, 1, 1]);
    const s = step(sys, { t: ref.simulation.tSim });
    const yS = s.y as number[];
    for (let i = 0; i < yS.length; i++) {
      expect(yS[i]).toBeCloseTo(ref.simulation.step2nd.y[i], 11);
    }

    const imp = impulse(sys, { t: ref.simulation.tSim });
    const yI = imp.y as number[];
    for (let i = 0; i < yI.length; i++) {
      expect(yI[i]).toBeCloseTo(ref.simulation.impulse2nd.y[i], 11);
    }

    // Default time grid matches SciPy _default_response_times
    const sDef = step(sys, { n: 15 });
    for (let i = 0; i < 15; i++) {
      expect(sDef.t[i]).toBeCloseTo(ref.simulation.stepDefault15.t[i], 11);
      expect((sDef.y as number[])[i]).toBeCloseTo(ref.simulation.stepDefault15.y[i], 11);
    }

    // Proper system with D != 0
    const sProp = step(tf([2, 1], [1, 3]), { t: ref.simulation.tSim });
    for (let i = 0; i < ref.simulation.tSim.length; i++) {
      expect((sProp.y as number[])[i]).toBeCloseTo(ref.simulation.stepProper.y[i], 11);
    }

    // lsim FOH (interp=true) and ZOH (interp=false) with nonzero x0
    const lFoh = lsim(sys, ref.simulation.lsimFoh.u, ref.simulation.tSim, [0.5, -0.25], {
      interp: true,
    });
    for (let i = 0; i < ref.simulation.tSim.length; i++) {
      expect((lFoh.y as number[])[i]).toBeCloseTo(ref.simulation.lsimFoh.y[i], 11);
      expect(lFoh.x[i][0]).toBeCloseTo(ref.simulation.lsimFoh.x[i][0], 11);
      expect(lFoh.x[i][1]).toBeCloseTo(ref.simulation.lsimFoh.x[i][1], 11);
    }

    const lZoh = lsim(sys, ref.simulation.lsimFoh.u, ref.simulation.tSim, [0.5, -0.25], {
      interp: false,
    });
    for (let i = 0; i < ref.simulation.tSim.length; i++) {
      expect((lZoh.y as number[])[i]).toBeCloseTo(ref.simulation.lsimZoh.y[i], 11);
    }
  });

  it('dstep, dimpulse, and dlsim match SciPy 1.18.1', () => {
    const sysD = dlti([0.5, 0.1], [1, -0.8, 0.25], { dt: 0.1 });
    const ds = dstep(sysD, { n: 12 });
    for (let i = 0; i < 12; i++) {
      expect(ds.t[i]).toBeCloseTo(ref.simulation.dstep.t[i], 12);
      expect((ds.y as number[])[i]).toBeCloseTo(ref.simulation.dstep.y[i], 12);
    }

    const di = dimpulse(sysD, { n: 12 });
    for (let i = 0; i < 12; i++) {
      expect(di.t[i]).toBeCloseTo(ref.simulation.dimpulse.t[i], 12);
      expect((di.y as number[])[i]).toBeCloseTo(ref.simulation.dimpulse.y[i], 12);
    }

    const dl = dlsim(sysD, ref.simulation.dlsim.u, undefined, [0.2, -0.1]);
    for (let i = 0; i < ref.simulation.dlsim.u.length; i++) {
      expect(dl.t[i]).toBeCloseTo(ref.simulation.dlsim.t[i], 12);
      expect((dl.y as number[])[i]).toBeCloseTo(ref.simulation.dlsim.y[i], 12);
    }

    // Continuous passed to dstep/dimpulse/dlsim throws RangeError
    expect(() => dstep(tf([1], [1, 1]))).toThrow(RangeError);
    expect(() => dimpulse(tf([1], [1, 1]))).toThrow(RangeError);
    expect(() => dlsim(tf([1], [1, 1]), [1, 1])).toThrow(RangeError);
  });

  it('initial and stateResponse match exact continuous & discrete state trajectories', () => {
    const sysC = ss(
      [
        [-1, 2],
        [0, -3],
      ],
      [[0], [1]],
      [[1, 0.5]],
      [[0]]
    );
    const rC = initial(sysC, [1, -2], ref.simulation.initialCont.t);
    for (let i = 0; i < ref.simulation.initialCont.t.length; i++) {
      expect((rC.y as number[])[i]).toBeCloseTo(ref.simulation.initialCont.y[i], 12);
      expect(rC.x[i][0]).toBeCloseTo(ref.simulation.initialCont.x[i][0], 12);
      expect(rC.x[i][1]).toBeCloseTo(ref.simulation.initialCont.x[i][1], 12);
    }

    const sysD = ss(
      [
        [0.8, 0.1],
        [0, 0.5],
      ],
      [[0], [1]],
      [[1, 0.5]],
      [[0]],
      0.1
    );
    const rD = initial(sysD, [1, -2], { n: 6 });
    for (let i = 0; i < 6; i++) {
      expect((rD.y as number[])[i]).toBeCloseTo(ref.simulation.initialDisc.y[i], 12);
      expect(rD.x[i][0]).toBeCloseTo(ref.simulation.initialDisc.x[i][0], 12);
      expect(rD.x[i][1]).toBeCloseTo(ref.simulation.initialDisc.x[i][1], 12);
    }

    // stateResponse with functional input u(t) = t on 1/(s+1): exact x(t) = t - 1 + exp(-t)
    const tGrid = [0, 0.25, 0.5, 0.75, 1.0];
    const sr = stateResponse(ss([[-1]], [[1]], [[1]], [[0]]), (t) => t, tGrid);
    for (let i = 0; i < tGrid.length; i++) {
      const exact = tGrid[i] - 1 + Math.exp(-tGrid[i]);
      expect(sr.x[i][0]).toBeCloseTo(exact, 12);
      expect((sr.y as number[])[i]).toBeCloseTo(exact, 12);
    }

    // Invalid x0 length throws RangeError
    expect(() => initial(sysC, [1])).toThrow(RangeError);
  });

  it('stepinfo and lsiminfo match analytical 1st-order and 2nd-order step metrics', () => {
    // 1st-order G(s) = 1 / (s + 1): riseTime = ln(9), settlingTime(2%) = ln(50), overshoot = 0
    const info1 = stepinfo(tf([1], [1, 1]));
    expect(info1.riseTime).toBeCloseTo(Math.log(9), 3);
    expect(info1.settlingTime).toBeCloseTo(Math.log(50), 3);
    expect(info1.overshoot).toBeCloseTo(0, 6);
    expect(info1.undershoot).toBeCloseTo(0, 6);

    // 2nd-order underdamped wn = 1, zeta = 0.5: overshoot = 100*exp(-pi*0.5/sqrt(0.75)), tp = pi/sqrt(0.75)
    const info2 = stepinfo(tf([1], [1, 1, 1]));
    const expectedOs = 100 * Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75));
    const expectedTp = Math.PI / Math.sqrt(0.75);
    expect(info2.overshoot).toBeCloseTo(expectedOs, 2);
    expect(info2.peakTime).toBeCloseTo(expectedTp, 2);
    expect(info2.peak).toBeCloseTo(1 + expectedOs / 100, 3);
    expect(info2.settlingMin).toBeLessThanOrEqual(1);
    expect(info2.settlingMax).toBeGreaterThan(1.15);

    // Non-minimum-phase undershoot: (-s + 1) / (s^2 + 3s + 2) -> DC gain 0.5, dips negative initially
    const infoNmp = stepinfo(tf([-1, 1], [1, 3, 2]));
    expect(infoNmp.undershoot).toBeGreaterThan(0);

    // Sampled array stepinfo with custom riseTimeLimits and negative step
    const tArr = [0, 1, 2, 3, 4, 5];
    const yDown = [2, 1.5, 1.1, 0.98, 1.0, 1.0];
    const infoDown = stepinfo(yDown, tArr, 1, 2, { riseTimeLimits: [0.2, 0.8] });
    expect(infoDown.riseTime).toBeGreaterThan(0);
    expect(infoDown.overshoot).toBeCloseTo(2, 10);

    // lsiminfo on damped oscillation
    const li = lsiminfo([0, 1.5, -0.4, 0.1, 0.01, 0], [0, 1, 2, 3, 4, 5], 0);
    expect(li.max).toBe(1.5);
    expect(li.maxTime).toBe(1);
    expect(li.min).toBe(-0.4);
    expect(li.minTime).toBe(2);
    expect(li.settlingTime).toBeGreaterThan(3);
    expect(li.settlingTime).toBeLessThan(4);

    // Error handling
    expect(() => stepinfo([])).toThrow(RangeError);
    expect(() => lsiminfo([])).toThrow(RangeError);
    expect(() => stepinfo([0, 1], [0, 1, 2])).toThrow(RangeError);
    expect(() => lsiminfo([0, 1], [1, 0])).toThrow(RangeError);
  });
});
