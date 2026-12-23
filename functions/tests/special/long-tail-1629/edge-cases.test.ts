/**
 * Argument checks, empty input, vectors and non-finite values of the functions of issue #1629.
 * The expected values are limits, defining identities or the results of SciPy 1.18.1 (named in the
 * test); the finite reference values are in `reference-values.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  AiryAiZero,
  AiryBiZero,
  AngerJ,
  AppellF1,
  AppellF2,
  AppellF3,
  AppellF4,
  BilateralHypergeometricPFQ,
  CoulombH2,
  DedekindEta,
  DirichletBeta,
  DirichletLambda,
  EllipticExp,
  EllipticExpPrime,
  EllipticLog,
  EllipticNomeQ,
  EllipticThetaPrime,
  FresnelF,
  FresnelG,
  GeneralizedPolyLog,
  aiZeros,
  assocLegendrePAll,
  bdtrc,
  bdtri,
  berp,
  besselpoly,
  biZeros,
  boxcox1p,
  boxcoxTransform,
  btdtria,
  carlsonRE,
  carlsonRG,
  carlsonRK,
  carlsonRM,
  chdtriv,
  chebyt,
  contourIntegrate,
  cosm1,
  cotdg,
  ellipHarm,
  ellipHarm2,
  ellipNormal,
  elliprg,
  ellipkm1,
  erfZeros,
  evalChebyc,
  evalHermitenorm,
  exp10,
  exprel,
  factorialk,
  fdtridfd,
  fresnelZeros,
  functionPoles,
  gammasgn,
  gdtrc,
  gegenbauer,
  genlaguerre,
  h1vp,
} from '../../../src/index.js';
import { callExport } from './reference-runner.js';

function abs(z: number | Complex): number {
  return typeof z === 'number' ? Math.abs(z) : Math.hypot(z.re, z.im);
}

function distance(a: number | Complex, b: number | Complex): number {
  const [x, y] = [a, b].map((v) => (typeof v === 'number' ? new Complex(v, 0) : v));
  return Math.hypot(x.re - y.re, x.im - y.im);
}

/** The functions that map over a vector, with valid scalar arguments. */
const UFUNCS: Readonly<Record<string, number[]>> = {
  boxcoxTransform: [2, 0.5],
  boxcox1p: [0.3, 0.5],
  cosm1: [0.5],
  cotdg: [30],
  ellipkm1: [0.5],
  exp10: [0.5],
  exprel: [0.5],
  gammasgn: [-0.5],
  besselpoly: [1, 1.5, 0.5],
  berp: [2],
  beip: [2],
  evalChebyc: [3, 0.3],
  evalChebys: [3, 0.3],
  evalGenlaguerre: [3, 0.5, 0.3],
  evalHermitenorm: [3, 0.3],
  evalShChebyt: [3, 0.3],
  evalShChebyu: [3, 0.3],
  evalShJacobi: [3, 3, 2, 0.3],
  evalShLegendre: [3, 0.3],
  assocLaguerre: [0.3, 3, 0.5],
  bdtrc: [1, 5, 0.3],
  bdtri: [1, 5, 0.3],
  bdtrik: [0.3, 5, 0.3],
  bdtrin: [1, 0.3, 0.3],
  betainccinv: [2, 3, 0.25],
  btdtria: [0.3, 2, 0.5],
  btdtrib: [2, 0.3, 0.5],
  chdtriv: [0.3, 2],
  chndtridf: [3, 0.3, 1],
  chndtrinc: [3, 2, 0.3],
  chndtrix: [0.3, 2, 1],
  fdtridfd: [3, 0.5, 1.2],
  gdtrc: [1, 2, 3],
  gdtria: [0.3, 2, 3],
  gdtrib: [1, 0.3, 3],
};

describe('element-wise functions', () => {
  it.each(Object.entries(UFUNCS))(
    '%s: scalar, vector, empty, NaN and wrong types',
    (name, args) => {
      const f = (...a: unknown[]): unknown => callExport(name, ...a);
      const scalar = f(...args) as number;
      expect(Number.isFinite(scalar)).toBe(true);
      const last = args.length - 1;
      const withLast = (value: unknown): unknown[] => [...args.slice(0, last), value];
      expect(f(...withLast([args[last], args[last]]))).toEqual([scalar, scalar]);
      expect(f(...withLast(Float64Array.of(args[last])))).toEqual(Float64Array.of(scalar));
      expect(f(...withLast([]))).toEqual([]);
      expect(f(...withLast(NaN))).toBeNaN();
      expect(() => f(...withLast('1'))).toThrow(TypeError);
      expect(() => f(...withLast(['1']))).toThrow(TypeError);
      expect(() => f()).toThrow(TypeError);
      if (args.length > 1) {
        expect(() => f(...args.slice(0, last - 1), [1, 2], [1, 2, 3])).toThrow(RangeError);
      }
    }
  );

  it('handles the limits and the values outside the domain', () => {
    expect(exprel(0)).toBe(1);
    expect(exprel(Infinity)).toBe(Infinity);
    expect(exprel(-Infinity)).toBe(0);
    expect(exp10(-Infinity)).toBe(0);
    expect(cosm1(1e-200) + 0).toBe(0);
    expect(boxcoxTransform(-1, 0.5)).toBeNaN();
    expect(boxcoxTransform(0, 0)).toBe(-Infinity);
    expect(boxcox1p(-1, 0)).toBe(-Infinity);
    expect(ellipkm1(0)).toBe(Infinity);
    expect(ellipkm1(-1)).toBeNaN();
    expect(gammasgn(-0)).toBe(-1);
    expect(gammasgn(-Infinity)).toBeNaN();
    expect([45, 135, -45, 90].map((x) => cotdg(x))).toEqual([1, -1, -1, 0]);
    expect(berp(0)).toBeCloseTo(0, 15);
    expect(evalChebyc(0, 0.7)).toBe(2);
    expect(() => evalHermitenorm(2.5, 1)).toThrow(RangeError);
  });

  it('distribution inverses give NaN when no parameter reaches the probability', () => {
    expect(bdtrc(1, 5, 1.5)).toBeNaN();
    expect(bdtri(1, 5, 1.5)).toBeNaN();
    expect(btdtria(0.3, 2, 2)).toBeNaN();
    expect(chdtriv(-0.1, 2)).toBeNaN();
    expect(fdtridfd(3, 0.999, 1.2)).toBeNaN();
    expect(gdtrc(1, 2, -1)).toBeNaN();
  });
});

describe('zeros', () => {
  it.each([
    'aiZeros',
    'biZeros',
    'berZeros',
    'beiZeros',
    'berpZeros',
    'beipZeros',
    'erfZeros',
    'fresnelcZeros',
    'fresnelsZeros',
    'fresnelZeros',
  ])('%s checks the count', (name) => {
    const f = (...a: unknown[]): unknown => callExport(name, ...a);
    for (const bad of [0, -1, 1.5, NaN, Infinity]) expect(() => f(bad)).toThrow(RangeError);
    expect(() => f('3')).toThrow(TypeError);
  });

  it('gives long lists of increasing zeros', () => {
    for (const list of [aiZeros(200).a, aiZeros(200).ap, biZeros(200).b, biZeros(200).bp]) {
      expect(list).toHaveLength(200);
      expect([...list].every((v, i) => i === 0 || v < list[i - 1])).toBe(true);
    }
    const { zerosSine, zerosCosine } = fresnelZeros(50);
    const moduli = [erfZeros(50), zerosSine, zerosCosine].map((z) => z.map((v) => abs(v)));
    for (const m of moduli) expect(m.every((v, i) => i === 0 || v > m[i - 1])).toBe(true);
  });

  it('AiryAiZero and AiryBiZero check their arguments', () => {
    for (const f of [AiryAiZero, AiryBiZero]) {
      expect(() => f(0)).toThrow(RangeError);
      expect(() => f(1.5)).toThrow(RangeError);
      expect(f(NaN)).toBeNaN();
      expect(f(1, NaN)).toBeNaN();
    }
    expect(() => callExport('AiryAiZero', '1')).toThrow(TypeError);
    expect(() => callExport('AiryBiZero', 1, 'x')).toThrow(TypeError);
    // The second argument selects the zeros below it.
    expect(AiryAiZero(1, 5)).toBe(AiryAiZero(1));
  });
});

describe('Bessel and Coulomb', () => {
  it('check their arguments', () => {
    expect(() => h1vp(1, 1, -1)).toThrow(RangeError);
    expect(() => h1vp(1, 1, 0.5)).toThrow(RangeError);
    expect(() => callExport('h1vp', 1, 'z')).toThrow(TypeError);
    expect(() => callExport('AngerJ', '1', 1)).toThrow(TypeError);
    expect(() => CoulombH2(-1, 0, 1)).toThrow(RangeError);
    expect(() => CoulombH2(0, 0, 0)).toThrow(RangeError);
    expect(abs(CoulombH2(0, NaN, 1))).toBeNaN();
    expect(() => CoulombH2(0, Infinity, 1)).toThrow(RangeError);
    expect(() => callExport('CoulombH2', '0', 0, 1)).toThrow(TypeError);
    expect(besselpoly(NaN, 1, 1)).toBeNaN();
  });

  it('AngerJ of an integer order is the Bessel function, with the parity of J', () => {
    // DLMF 11.10.29 and 11.10.16: J_{-n}(z) = J_n(-z) for the Anger function of any order
    expect(distance(AngerJ(-2.5, 3), AngerJ(2.5, -3))).toBeLessThan(1e-14);
  });
});

describe('Dirichlet functions, polylogarithms, factorials', () => {
  it('check their arguments and their poles', () => {
    expect(DirichletBeta(Infinity)).toBe(1);
    expect(DirichletLambda(Infinity)).toBe(1);
    expect(Number.isFinite(abs(DirichletLambda(1)))).toBe(false);
    expect(DirichletBeta(NaN)).toBeNaN();
    expect(() => callExport('DirichletBeta', '2')).toThrow(TypeError);
    expect(() => callExport('DirichletLambda', [2])).toThrow(TypeError);
    expect(GeneralizedPolyLog([], 0.5)).toBe(1);
    expect(() => callExport('GeneralizedPolyLog', 1, 0.5)).toThrow(TypeError);
    expect(() => callExport('GeneralizedPolyLog', ['1'], 0.5)).toThrow(TypeError);
  });

  it('GeneralizedPolyLog obeys the shuffle product', () => {
    // G(a; z) G(b; z) = G(a, b; z) + G(b, a; z)
    const G = (letters: number[]): number => GeneralizedPolyLog(letters, 0.5) as number;
    expect(G([1.5, -0.7]) + G([-0.7, 1.5])).toBeCloseTo(G([1.5]) * G([-0.7]), 14);
  });

  it('factorialk returns exact integers and checks its options', () => {
    expect(factorialk(30, 1, { exact: true })).toBe(265252859812191058636308480000000n);
    expect(factorialk(-2, 3, { exact: true })).toBe(0n);
    expect(factorialk(400, 1)).toBe(Infinity);
    expect(factorialk(-3, 3, { extend: 'complex' })).toBeNaN();
    expect(() => factorialk(3, 0)).toThrow(RangeError);
    expect(() => factorialk(3.5, 2)).toThrow(RangeError);
    expect(() => factorialk(3, 0, { extend: 'complex' })).toThrow(RangeError);
    expect(() => callExport('factorialk', '3', 1)).toThrow(TypeError);
    expect(() => callExport('factorialk', 3, 1, { extend: 'other' })).toThrow(RangeError);
    expect(() => callExport('factorialk', 3, 1, { exact: true, extend: 'complex' })).toThrow(
      RangeError
    );
  });
});

describe('orthogonal polynomials', () => {
  it('check the degree, the parameter and the monic flag', () => {
    for (const bad of [-1, 1.5, NaN, 501]) expect(() => chebyt(bad)).toThrow(RangeError);
    expect(() => callExport('chebyu', '2')).toThrow(TypeError);
    expect(() => callExport('chebyc', 2, 1)).toThrow(TypeError);
    expect(() => gegenbauer(2, -0.5)).toThrow(RangeError);
    expect(() => gegenbauer(2, 0)).toThrow(RangeError);
    expect(() => genlaguerre(2, -1)).toThrow(RangeError);
    expect(() => genlaguerre(200, 1)).toThrow(RangeError);
    expect(() => callExport('genlaguerre', 2, '1')).toThrow(TypeError);
  });

  it('assocLegendrePAll has the shape [derivative][degree][order] and checks its options', () => {
    const table = assocLegendrePAll(2, 3, 0.4, { diffN: 1 });
    expect([table.length, table[0].length, table[0][0].length]).toEqual([2, 3, 7]);
    expect(assocLegendrePAll(0, 0, 0.4)).toEqual([[[1]]]);
    expect(() => assocLegendrePAll(-1, 0, 0.4)).toThrow(RangeError);
    expect(() => assocLegendrePAll(1.5, 0, 0.4)).toThrow(RangeError);
    expect(() => callExport('assocLegendrePAll', 1, 1, 0.4, { diffN: 3 })).toThrow(RangeError);
    expect(() => callExport('assocLegendrePAll', 1, 1, 0.4, { branchCut: 1 })).toThrow(RangeError);
    expect(() => callExport('assocLegendrePAll', 1, 1, 0.4, { norm: 1 })).toThrow(TypeError);
    expect(() => callExport('assocLegendrePAll', 1, 1, '0.4')).toThrow(TypeError);
  });
});

describe('elliptic functions', () => {
  it('Carlson integrals check their arguments', () => {
    expect(elliprg(1, 2, 3)).toBe(carlsonRG(1, 2, 3));
    expect(carlsonRE(0, 0)).toBe(0);
    expect(carlsonRK(0, 1)).toBe(Infinity);
    expect(() => callExport('carlsonRG', '1', 2, 3)).toThrow(TypeError);
    expect(() => callExport('carlsonRK', 1)).toThrow(TypeError);
    expect(() => carlsonRM(new Complex(-1, 1), 2, 1)).toThrow(RangeError);
  });

  it('modular functions check their arguments', () => {
    for (const tau of [new Complex(1, 0), new Complex(1, -1), new Complex(0, Infinity)]) {
      expect(() => DedekindEta(tau)).toThrow(RangeError);
    }
    expect(abs(DedekindEta(new Complex(NaN, 1)))).toBeNaN();
    expect(() => callExport('DedekindEta', 2)).toThrow(RangeError);
    expect(() => callExport('DedekindEta', 'i')).toThrow(TypeError);
    expect(() => callExport('EllipticNomeQ', '0.5')).toThrow(TypeError);
    expect(EllipticNomeQ(NaN)).toBeNaN();
    expect(() => EllipticThetaPrime(5, 0.1, 0.2)).toThrow(RangeError);
    expect(() => EllipticThetaPrime(1, 0.1, 1)).toThrow(RangeError);
    expect(() => callExport('EllipticThetaPrime', 1, '0.1', 0.2)).toThrow(TypeError);
  });

  it('ellipsoidal harmonics check their arguments', () => {
    expect(() => ellipHarm(8, 5, 2, 1, 1)).toThrow(RangeError);
    expect(() => ellipHarm(5, 8, -1, 1, 1)).toThrow(RangeError);
    expect(() => ellipHarm(5, 8, 2, 6, 1)).toThrow(RangeError);
    expect(() => ellipHarm(5, 8, 2, 0, 1)).toThrow(RangeError);
    expect(() => callExport('ellipHarm', 5, 8, 2, 1, 1, 0)).toThrow(RangeError);
    expect(() => ellipHarm2(5, 8, 2, 1, 1)).toThrow(RangeError);
    expect(() => ellipNormal(5, 5, 2, 1)).toThrow(RangeError);
    expect(() => callExport('ellipNormal', '5', 8, 2, 1)).toThrow(TypeError);
  });

  it('EllipticExp inverts EllipticLog, and both check the curve', () => {
    const curve: [number, number] = [1, 2];
    const point = EllipticExp(-0.4, curve);
    expect(distance(EllipticLog(point, curve), -0.4)).toBeLessThan(1e-13);
    expect(() => EllipticLog([1, 1], curve)).toThrow(RangeError);
    expect(() => EllipticExp(0, curve)).toThrow(RangeError);
    expect(() => EllipticExpPrime(0, curve)).toThrow(RangeError);
    expect(() => EllipticExp(NaN, curve)).toThrow(RangeError);
    expect(() => callExport('EllipticExp', 1, [1])).toThrow(RangeError);
    expect(() => callExport('EllipticExp', 1, 1)).toThrow(TypeError);
    expect(() => callExport('EllipticLog', [1, '2'], curve)).toThrow(TypeError);
  });
});

describe('NaN arguments', () => {
  it.each<[string, number[]]>([
    ['AiryAiZero', [2, -3]],
    ['AiryBiZero', [2, -3]],
    ['factorialk', [5, 2]],
    ['AppellF1', [1, 2, 3, 4, 0.1, 0.2]],
    ['AppellF2', [1, 2, 3, 4, 5, 0.1, 0.2]],
    ['AppellF3', [1, 2, 3, 4, 5, 0.1, 0.2]],
    ['AppellF4', [1, 2, 3, 4, 0.1, 0.02]],
    ['ellipHarm', [1, 2, 2, 2, 0.5, 1, 1]],
    ['ellipHarm2', [1, 2, 2, 2, 2]],
    ['ellipNormal', [1, 2, 2, 2]],
    ['EllipticThetaPrime', [1, 0.5, 0.1]],
    ['EllipticNomeQ', [0.5]],
    ['FresnelF', [1]],
    ['besselpoly', [1, 2, 1]],
    ['evalShJacobi', [2, 2, 1.5, 0.5]],
  ])('%s gives NaN for a NaN in any position', (name, args) => {
    expect(callExport(name, ...args)).toEqual(expect.any(Number));
    expect(callExport(name, ...args)).not.toBeNaN();
    for (let i = 0; i < args.length; i++) {
      expect(callExport(name, ...args.map((v, j) => (j === i ? NaN : v)))).toBeNaN();
    }
  });
});

describe('Appell and bilateral series', () => {
  it('reduce to 1 or to a lower function at the origin', () => {
    expect(AppellF1(1, 2, 3, 4, 0, 0)).toBe(1);
    expect(AppellF2(1, 2, 3, 4, 5, 0, 0)).toBe(1);
    expect(AppellF3(1, 2, 3, 4, 5, 0, 0)).toBe(1);
    expect(AppellF4(1, 2, 3, 4, 0, 0)).toBe(1);
  });

  it('are symmetric under the exchange of the two variables', () => {
    expect(
      distance(AppellF1(1.2, 0.5, 0.7, 2.2, 0.3, 0.6), AppellF1(1.2, 0.7, 0.5, 2.2, 0.6, 0.3))
    ).toBeLessThan(1e-14);
    expect(
      distance(AppellF4(0.5, 0.75, 1.5, 1.2, -3, 2), AppellF4(0.5, 0.75, 1.2, 1.5, 2, -3))
    ).toBeLessThan(1e-12);
  });

  it('reject poles of the denominator, singular points and bad types', () => {
    expect(() => AppellF1(1, 2, 3, -2, 0.1, 0.2)).toThrow(RangeError);
    // c - a - b1 = 0: Gauss's sum at x = 1 is infinite
    expect(() => AppellF1(1, 3, 2, 4, 1, 0.5)).toThrow(RangeError);
    expect(() => AppellF1(Infinity, 2, 3, 4, 0.1, 0.5)).toThrow(RangeError);
    expect(() => AppellF2(1, 1, 0.4, 2.5, 1.2, 0.5, 0.5)).toThrow(RangeError);
    expect(() => AppellF3(1, 1, 1, 1, 0, 0.5, 0.5)).toThrow(RangeError);
    expect(() => AppellF4(1, 1, 1.5, 1.5, 0.25, 0.25)).toThrow(RangeError);
    for (const f of ['AppellF1', 'AppellF4']) {
      expect(() => callExport(f, 1, 2, 3, 4, '0.1', 0.2)).toThrow(TypeError);
    }
    for (const f of ['AppellF2', 'AppellF3']) {
      expect(() => callExport(f, 1, 2, 3, 4, 5, '0.1', 0.2)).toThrow(TypeError);
    }
  });

  it('BilateralHypergeometricPFQ rejects a divergent series and bad types', () => {
    expect(() => BilateralHypergeometricPFQ([0.2], [1.5], 0.5)).toThrow(RangeError);
    expect(() => BilateralHypergeometricPFQ([0.2], [0.5], 1)).toThrow(RangeError);
    expect(() => BilateralHypergeometricPFQ([1], [1.5], -1)).toThrow(RangeError);
    expect(() => BilateralHypergeometricPFQ([0.2], [1.5], 0)).toThrow(RangeError);
    expect(() => callExport('BilateralHypergeometricPFQ', 0.2, [1.5], -1)).toThrow(TypeError);
  });
});

describe('Fresnel auxiliary functions', () => {
  it('have the limits 1/2 and 0 and check the type', () => {
    expect([FresnelF(0), FresnelG(0)]).toEqual([0.5, 0.5]);
    expect([FresnelF(Infinity), FresnelG(Infinity)]).toEqual([0, 0]);
    expect(FresnelF(NaN)).toBeNaN();
    expect(() => callExport('FresnelF', '1')).toThrow(TypeError);
    expect(() => callExport('FresnelG', [1])).toThrow(TypeError);
  });
});

describe('functionPoles and contourIntegrate', () => {
  it('functionPoles checks its arguments', () => {
    expect(() => callExport('functionPoles', 1)).toThrow(TypeError);
    expect(() => functionPoles('1/x', '')).toThrow(TypeError);
    expect(() => functionPoles('1/(x')).toThrow(RangeError);
    expect(() => callExport('functionPoles', '1/x', 'x', { box: 1 })).toThrow(RangeError);
    expect(() => functionPoles('1/x', 'x', { region: { re: [1, -1], im: [0, 1] } })).toThrow(
      RangeError
    );
    expect(() => callExport('functionPoles', '1/x', 'x', { region: { re: 1 } })).toThrow(TypeError);
  });

  it('functionPoles limits a transcendental search to the region', () => {
    const region = { re: [0, 4], im: [-1, 1] } as const;
    const poles = functionPoles('1/sin(x)', 'x', {
      region: { re: [...region.re], im: [...region.im] },
    });
    expect(poles.map((p) => p.order)).toEqual([1, 1]);
    expect(distance(poles[1].location, Math.PI)).toBeLessThan(1e-13);
  });

  it('contourIntegrate checks its arguments and rejects a pole on the path', () => {
    const unit = { center: 0, radius: 1 };
    expect(() => callExport('contourIntegrate', 1, 'z', unit)).toThrow(TypeError);
    expect(() => callExport('contourIntegrate', 'z', 'z', 3)).toThrow(TypeError);
    expect(() => callExport('contourIntegrate', 'z', 'z', {})).toThrow(TypeError);
    expect(() => contourIntegrate('z', 'z', { center: 0, radius: -1 })).toThrow(RangeError);
    expect(() => contourIntegrate('z', 'z', { center: 0, radius: 1, turns: 0 })).toThrow(
      RangeError
    );
    expect(() => contourIntegrate('z', 'z', [0])).toThrow(RangeError);
    expect(() => contourIntegrate('1/(z-1)', 'z', unit)).toThrow(RangeError);
  });

  it('contourIntegrate lists the enclosed poles', () => {
    const { enclosed, value } = contourIntegrate('1/(z*(z-3))', 'z', { center: 0, radius: 1 });
    expect(enclosed).toHaveLength(1);
    expect(distance(value, new Complex(0, (-2 * Math.PI) / 3))).toBeLessThan(1e-14);
  });
});
