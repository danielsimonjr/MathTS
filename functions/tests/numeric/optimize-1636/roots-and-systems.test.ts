/**
 * Differential & behavioral tests for issue #1636 (FN-NUM-3):
 * Scalar root finders (bisect, brenth, toms748, fzero, rootScalar, RootResults),
 * 1-D minimization (golden, fminbnd, minimizeScalar methods), elementwise vectorized
 * routines (bracketMinimum, bracketRoot, findMinimum, findRootElementwise),
 * Laguerre polynomial roots, and nonlinear system solvers (InverseJacobian,
 * BroydenFirst, KrylovJacobian, broyden1, broyden2, anderson, diagbroyden,
 * linearmixing, excitingmixing, newtonKrylov, rootResult, extended root/fsolve).
 *
 * Reference values are pinned from SciPy 1.18.1 / NumPy 2.5.5 via optimize-1636-ref.py.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  BroydenFirst,
  InverseJacobian,
  KrylovJacobian,
  LaGuerre,
  OptimizeResult,
  RootResults,
  anderson,
  bisect,
  bracketMinimum,
  bracketRoot,
  brenth,
  broyden1,
  broyden2,
  diagbroyden,
  excitingmixing,
  findMinimum,
  findRootElementwise,
  fminbnd,
  fsolve,
  fzero,
  golden,
  laguerreRoots,
  linearmixing,
  minimizeScalar,
  newtonKrylov,
  root,
  rootResult,
  rootScalar,
  toms748,
} from '../../../src/index.js';

interface RootsFixture {
  scalarRoots: {
    dottie: { bisect: number; brenth: number; toms748: number; rootScalar: number };
    cubic: { bisect: number; brenth: number; toms748: number };
    exp: { brenth: number; toms748: number };
    golden: number;
  };
  nonlinSystem: { x: number[] };
  laguerre: {
    realCubic: { coeffsAsc: number[]; roots: [number, number][] };
    imagQuad: { coeffsAsc: number[]; roots: [number, number][] };
    complexQuad: { coeffsAsc: number[]; roots: [number, number][] };
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./optimize-1636-ref.json', import.meta.url), 'utf8')
) as RootsFixture;

function expectClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-11): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    Math.max(absTol, relTol * Math.abs(expected))
  );
}

describe('#1636 Scalar root finders and 1-D minimization', () => {
  const dottie = (x: number): number => Math.cos(x) - x;
  const dottiePrime = (x: number): number => -Math.sin(x) - 1;
  const dottiePrime2 = (x: number): number => -Math.cos(x);
  const cubic = (x: number): number => x ** 3 - 2 * x - 5;
  const expEq = (x: number): number => Math.exp(-x) - x;

  it('bisect, brenth, and toms748 match SciPy 1.18.1 to 1e-11', () => {
    expectClose(bisect(dottie, 0, 1), ref.scalarRoots.dottie.bisect, 1e-11);
    expectClose(brenth(dottie, 0, 1), ref.scalarRoots.dottie.brenth, 1e-11);
    expectClose(toms748(dottie, 0, 1), ref.scalarRoots.dottie.toms748, 1e-11);
    expectClose(toms748(dottie, 0, 1, { k: 1 }), ref.scalarRoots.dottie.toms748, 1e-11);

    expectClose(bisect(cubic, 2, 3), ref.scalarRoots.cubic.bisect, 1e-11);
    expectClose(brenth(cubic, 2, 3), ref.scalarRoots.cubic.brenth, 1e-11);
    expectClose(toms748(cubic, 2, 3), ref.scalarRoots.cubic.toms748, 1e-11);

    expectClose(brenth(expEq, 0, 1), ref.scalarRoots.exp.brenth, 1e-11);
    expectClose(toms748(expEq, 0, 1), ref.scalarRoots.exp.toms748, 1e-11);

    // fullOutput returns { root, results: RootResults }
    const full = brenth(dottie, 0, 1, { fullOutput: true });
    expect(full.results).toBeInstanceOf(RootResults);
    expect(full.results.converged).toBe(true);
    expect(full.results.iterations).toBeGreaterThan(0);
    expect(full.results.functionCalls).toBeGreaterThan(2);
    expectClose(full.root, ref.scalarRoots.dottie.brenth, 1e-11);
  });

  it('rootScalar dispatches all 8 SciPy methods and auto-selects from inputs', () => {
    const bracketMethods = ['brentq', 'brenth', 'bisect', 'ridder', 'toms748'] as const;
    for (const method of bracketMethods) {
      const r = rootScalar(dottie, { method, bracket: [0, 1] });
      expect(r, `method=${method}`).toBeInstanceOf(RootResults);
      expect(r.converged).toBe(true);
      expectClose(r.root, ref.scalarRoots.dottie.rootScalar, 1e-10);
    }

    const rSec = rootScalar(dottie, { method: 'secant', x0: 0.5, x1: 0.8 });
    expect(rSec.converged).toBe(true);
    expectClose(rSec.root, ref.scalarRoots.dottie.rootScalar, 1e-10);

    const rNewt = rootScalar(dottie, { method: 'newton', x0: 0.5, fprime: dottiePrime });
    expect(rNewt.converged).toBe(true);
    expectClose(rNewt.root, ref.scalarRoots.dottie.rootScalar, 1e-10);

    const rHal = rootScalar(dottie, {
      method: 'halley',
      x0: 0.5,
      fprime: dottiePrime,
      fprime2: dottiePrime2,
    });
    expect(rHal.converged).toBe(true);
    expectClose(rHal.root, ref.scalarRoots.dottie.rootScalar, 1e-10);

    // Auto-method selection
    expect(rootScalar(dottie, { bracket: [0, 1] }).method).toBe('brentq');
    expect(rootScalar(dottie, { x0: 0.5, fprime: dottiePrime }).method).toBe('newton');
    expect(rootScalar(dottie, { x0: 0.5, fprime: dottiePrime, fprime2: dottiePrime2 }).method).toBe(
      'halley'
    );
    expect(rootScalar(dottie, { x0: 0.5 }).method).toBe('secant');
  });

  it('fzero finds roots from scalar guess x0 (outward bracket search) or [a, b]', () => {
    expectClose(
      fzero((x) => x * x - 2, 1),
      Math.SQRT2,
      1e-11
    );
    expectClose(
      fzero((x) => x * x - 2, [1, 2]),
      Math.SQRT2,
      1e-11
    );
    expectClose(fzero(dottie, 0.5), ref.scalarRoots.dottie.rootScalar, 1e-11);

    const full = fzero((x) => x * x - 2, 1, { fullOutput: true });
    expect(full.exitflag).toBe(1);
    expectClose(full.x, Math.SQRT2, 1e-11);
    expect(Math.abs(full.fval)).toBeLessThan(1e-11);

    // Function with no real root throws convergence error (or exitflag -6 with fullOutput)
    expect(() => fzero((x) => x * x + 1, 0)).toThrow(/bracket/);
    expect(fzero((x) => x * x + 1, 0, { fullOutput: true }).exitflag).toBe(-6);
  });

  it('golden, fminbnd, and minimizeScalar(method="golden"|"brent") match SciPy 1.18.1', () => {
    const f = (x: number): number => (x - 2.25) ** 2 + 1;
    expectClose(golden(f, { brack: [0, 5] }), ref.scalarRoots.golden, 1e-6);
    expectClose(golden(f), ref.scalarRoots.golden, 1e-6);
    const gFull = golden(f, { brack: [0, 5], fullOutput: true });
    expectClose(gFull.x, ref.scalarRoots.golden, 1e-6);
    expectClose(gFull.fval, 1, 1e-9);

    expectClose(fminbnd(f, 0, 5), 2.25, 1e-7);
    const bFull = fminbnd(f, 0, 5, { fullOutput: true });
    expect(bFull.exitflag).toBe(1);
    expectClose(bFull.x, 2.25, 1e-7);

    const msGolden = minimizeScalar(f, { bracket: [0, 5], method: 'golden' });
    expectClose(msGolden.x, 2.25, 1e-6);
    const msBrent = minimizeScalar(f, { method: 'brent' });
    expectClose(msBrent.x, 2.25, 1e-6);

    expect(() => Reflect.apply(minimizeScalar, undefined, [f, { bogus: 1 }])).toThrow(TypeError);
  });

  it('elementwise bracketMinimum, bracketRoot, findMinimum, findRootElementwise solve batches', () => {
    const targets = [2, -3, 5];
    const bm = bracketMinimum((x, i) => (x - targets[i]) ** 2, [0, 0, 0]);
    expect(bm.success).toEqual([true, true, true]);
    for (let i = 0; i < targets.length; i++) {
      expect(bm.bracket[0][i]).toBeLessThan(bm.bracket[1][i]);
      expect(bm.bracket[1][i]).toBeLessThan(bm.bracket[2][i]);
      expect(bm.fBracket[1][i]).toBeLessThanOrEqual(bm.fBracket[0][i]);
      expect(bm.fBracket[1][i]).toBeLessThanOrEqual(bm.fBracket[2][i]);
    }

    const fm = findMinimum((x, i) => (x - targets[i]) ** 2, [bm.bracket[0], bm.bracket[2]]);
    expect(fm.success).toEqual([true, true, true]);
    for (let i = 0; i < targets.length; i++) expectClose(fm.x[i], targets[i], 1e-6);

    const br = bracketRoot((x, i) => x - targets[i], [0, 0, 0]);
    expect(br.success).toEqual([true, true, true]);
    const fr = findRootElementwise((x, i) => x - targets[i], br.bracket);
    expect(fr.success).toEqual([true, true, true]);
    for (let i = 0; i < targets.length; i++) expectClose(fr.x[i], targets[i], 1e-10);
  });

  it('laguerreRoots / LaGuerre finds real and complex roots matching NumPy 2.5.5', () => {
    expect(LaGuerre).toBe(laguerreRoots);
    for (const c of [ref.laguerre.realCubic, ref.laguerre.imagQuad, ref.laguerre.complexQuad]) {
      const roots = laguerreRoots(c.coeffsAsc);
      expect(roots.length).toBe(c.roots.length);
      for (let i = 0; i < roots.length; i++) {
        expectClose(roots[i].re, c.roots[i][0], 1e-9, 1e-9);
        expectClose(roots[i].im, c.roots[i][1], 1e-9, 1e-9);
      }
    }
    // Descending order matches NumPy np.roots ordering
    const desc = laguerreRoots([1, -6, 11, -6], { order: 'descending' });
    expect(desc.map((z) => Math.round(z.re))).toEqual([1, 2, 3]);
  });
});

describe('#1636 Nonlinear system solvers, Jacobian classes, and root/fsolve dispatch', () => {
  const sysF = (v: number[]): number[] => [
    v[0] + 0.5 * (v[0] - v[1]) ** 3 - 1.0,
    0.5 * (v[1] - v[0]) ** 3 + v[1],
  ];
  const sysJac = (v: number[]): number[][] => {
    const d2 = 1.5 * (v[0] - v[1]) ** 2;
    return [
      [1 + d2, -d2],
      [-d2, 1 + d2],
    ];
  };

  it('BroydenFirst, InverseJacobian, and KrylovJacobian classes operate cleanly', () => {
    const bf = new BroydenFirst({ alpha: 0.5 });
    bf.setup([0, 0], sysF([0, 0]), sysF);
    const inv = new InverseJacobian(bf);
    const v = [1, -2];
    const mv = inv.matvec(v);
    const back = inv.solve(mv);
    expectClose(back[0], v[0], 1e-10);
    expectClose(back[1], v[1], 1e-10);
    expect(inv.todense().length).toBe(2);

    const kj = new KrylovJacobian();
    kj.setup([0.5, 0.2], sysF([0.5, 0.2]), sysF);
    const jv = kj.matvec([1, 0]);
    const exactJ = sysJac([0.5, 0.2]);
    expectClose(jv[0], exactJ[0][0], 1e-5);
    expectClose(jv[1], exactJ[1][0], 1e-5);
  });

  it('broyden1, broyden2, anderson, diagbroyden, linearmixing, excitingmixing, newtonKrylov converge', () => {
    const expected = ref.nonlinSystem.x;

    const solvers = [
      ['broyden1', () => broyden1(sysF, [0, 0], { fTol: 1e-8 })],
      ['broyden2', () => broyden2(sysF, [0, 0], { fTol: 1e-8 })],
      ['anderson', () => anderson(sysF, [0, 0], { fTol: 1e-8 })],
      ['diagbroyden', () => diagbroyden(sysF, [0, 0], { fTol: 1e-7 })],
      ['linearmixing', () => linearmixing(sysF, [0, 0], { alpha: -0.5, fTol: 1e-7 })],
      ['excitingmixing', () => excitingmixing(sysF, [0, 0], { fTol: 1e-7 })],
      ['newtonKrylov', () => newtonKrylov(sysF, [0, 0], { fTol: 1e-8 })],
    ] as const;

    for (const [name, run] of solvers) {
      const sol = run();
      expectClose(sol[0], expected[0], 1e-5, 1e-5);
      expectClose(sol[1], expected[1], 1e-5, 1e-5);
      const r = sysF(sol);
      expect(Math.max(Math.abs(r[0]), Math.abs(r[1])), `solver=${name}`).toBeLessThan(1e-6);
    }
  });

  it('rootResult, root, and fsolve support all methods, analytic jac, fullOutput, and reject unknown opts', () => {
    const expected = ref.nonlinSystem.x;
    const methods = [
      'hybr',
      'lm',
      'dogleg',
      'broyden1',
      'broyden2',
      'anderson',
      'linearmixing',
      'diagbroyden',
      'excitingmixing',
      'krylov',
      'df-sane',
    ] as const;

    for (const method of methods) {
      const r = rootResult(sysF, [0, 0], { method, jac: sysJac, tol: 1e-6 });
      expect(r, `rootResult(${method})`).toBeInstanceOf(OptimizeResult);
      expect(r.success, `rootResult(${method}) msg=${r.message}`).toBe(true);
      expectClose(r.x[0], expected[0], 1e-4, 1e-4);
      expectClose(r.x[1], expected[1], 1e-4, 1e-4);
    }

    // fsolve uses analytic jac when provided
    let jacCalls = 0;
    const solJac = fsolve(sysF, [0, 0], {
      jac: (v) => {
        jacCalls++;
        return sysJac(v);
      },
    });
    expect(jacCalls).toBeGreaterThan(0);
    expectClose(solJac[0], expected[0], 1e-9);
    expectClose(solJac[1], expected[1], 1e-9);

    // root(method='lm', fullOutput: true) returns OptimizeResult
    const rFull = root(sysF, [0, 0], { method: 'lm', fullOutput: true });
    expect(rFull).toBeInstanceOf(OptimizeResult);
    expect(rFull.success).toBe(true);
    expectClose(rFull.x[0], expected[0], 1e-6);

    expect(() => Reflect.apply(fsolve, undefined, [sysF, [0, 0], { bogus: 1 }])).toThrow(TypeError);
  });
});
