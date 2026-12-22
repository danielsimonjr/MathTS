/**
 * Differential tests for arbitrary-order Kelvin functions & 4-tuple, Mathieu derivatives
 * (mathieuCem/Sem/CePrime/SePrime), Parabolic Cylinder D large-|x| & pbdv, prolate spheroidal
 * radial proRad1 & derivative, and associated Legendre (legendreP 3-arg, MATLAB legendre,
 * SciPy assocLegendreP) (GitHub issue #1627, rows 28, 42, 46, 47, 53, 57, 58, 60, 62).
 *
 * Oracle: SciPy 1.18.1 and mpmath 1.3.0, pinned in `oracle-1627-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import {
  kelvinBer,
  kelvinBei,
  kelvinKer,
  kelvinKei,
  kelvinBerp,
  kelvinBeip,
  kelvinKerp,
  kelvinKeip,
  kelvin,
  mathieuCe,
  mathieuSe,
  mathieuCePrime,
  mathieuSePrime,
  mathieuCem,
  mathieuSem,
  parabolicCylinderD,
  parabolicCylinderDPrime,
  pbdv,
  spheroidalRadial,
  spheroidalRadialPrime,
  proRad1,
  legendreP,
  legendre,
  assocLegendreP,
} from '../../../src/index.js';
import oracle from './oracle-1627-ref.json';
import { assertCxClose, assertRealClose, expectReal } from './helpers.js';

describe('#1627 Kelvin functions: arbitrary order, ker/kei, derivatives, 4-tuple (SciPy 1.18.1 / mpmath 1.3.0)', () => {
  it('arbitrary-order ber/bei/ker/kei and berp/beip/kerp/keip match mpmath', () => {
    for (const row of oracle.kelvinOrder) {
      const tag = `(${row.nu}, ${row.x})`;
      assertRealClose(kelvinBer(row.nu, row.x), row.ber, 1e-10, `kelvinBer${tag}`);
      assertRealClose(kelvinBei(row.nu, row.x), row.bei, 1e-10, `kelvinBei${tag}`);
      assertRealClose(kelvinKer(row.nu, row.x), row.ker, 1e-10, `kelvinKer${tag}`);
      assertRealClose(kelvinKei(row.nu, row.x), row.kei, 1e-10, `kelvinKei${tag}`);
      assertRealClose(kelvinBerp(row.nu, row.x), row.berp, 1e-10, `kelvinBerp${tag}`);
      assertRealClose(kelvinBeip(row.nu, row.x), row.beip, 1e-10, `kelvinBeip${tag}`);
      assertRealClose(kelvinKerp(row.nu, row.x), row.kerp, 1e-10, `kelvinKerp${tag}`);
      assertRealClose(kelvinKeip(row.nu, row.x), row.keip, 1e-10, `kelvinKeip${tag}`);
      // 1-arg order-0 convenience matches 2-arg (0, x)
      if (row.nu === 0) {
        assertRealClose(kelvinBer(row.x), row.ber, 1e-12, `kelvinBer(${row.x})`);
        assertRealClose(kelvinBei(row.x), row.bei, 1e-12, `kelvinBei(${row.x})`);
        assertRealClose(kelvinKer(row.x), row.ker, 1e-12, `kelvinKer(${row.x})`);
        assertRealClose(kelvinKei(row.x), row.kei, 1e-12, `kelvinKei(${row.x})`);
        assertRealClose(kelvinBerp(row.x), row.berp, 1e-12, `kelvinBerp(${row.x})`);
        assertRealClose(kelvinBeip(row.x), row.beip, 1e-12, `kelvinBeip(${row.x})`);
        assertRealClose(kelvinKerp(row.x), row.kerp, 1e-12, `kelvinKerp(${row.x})`);
        assertRealClose(kelvinKeip(row.x), row.keip, 1e-12, `kelvinKeip(${row.x})`);
      }
    }
  });

  it('kelvin(x) 4-tuple [Be, Ke, Bep, Kep] matches scipy.special.kelvin', () => {
    for (const row of oracle.kelvinTuple) {
      const [Be, Ke, Bep, Kep] = kelvin(row.x);
      assertCxClose(Be, row.Be, 1e-10, `kelvin(${row.x}) Be`);
      assertCxClose(Ke, row.Ke, 1e-10, `kelvin(${row.x}) Ke`);
      assertCxClose(Bep, row.Bep, 1e-10, `kelvin(${row.x}) Bep`);
      assertCxClose(Kep, row.Kep, 1e-10, `kelvin(${row.x}) Kep`);
    }
    expect(Number.isNaN(kelvinBer(NaN))).toBe(true);
    expect(Number.isNaN(kelvinKer(0, NaN))).toBe(true);
  });
});

describe('#1627 Mathieu cem/sem, Parabolic Cylinder pbdv, Spheroidal proRad1 (SciPy 1.18.1)', () => {
  it('mathieuCem, mathieuSem, mathieuCePrime, mathieuSePrime match scipy.special', () => {
    for (const row of oracle.mathieu) {
      const tag = `(${row.m}, ${row.q}, ${row.x})`;
      const [ce, cep] = mathieuCem(row.m, row.q, row.x);
      assertRealClose(ce, row.ce, 1e-10, `mathieuCem[0]${tag}`, 1e-10);
      assertRealClose(cep, row.cep, 1e-10, `mathieuCem[1]${tag}`, 1e-10);
      assertRealClose(mathieuCe(row.m, row.q, row.x), row.ce, 1e-10, `mathieuCe${tag}`, 1e-10);
      assertRealClose(
        mathieuCePrime(row.m, row.q, row.x),
        row.cep,
        1e-10,
        `mathieuCePrime${tag}`,
        1e-10
      );
      if (row.se !== undefined && row.sep !== undefined) {
        const [se, sep] = mathieuSem(row.m, row.q, row.x);
        assertRealClose(se, row.se, 1e-10, `mathieuSem[0]${tag}`, 1e-10);
        assertRealClose(sep, row.sep, 1e-10, `mathieuSem[1]${tag}`, 1e-10);
        assertRealClose(mathieuSe(row.m, row.q, row.x), row.se, 1e-10, `mathieuSe${tag}`, 1e-10);
        assertRealClose(
          mathieuSePrime(row.m, row.q, row.x),
          row.sep,
          1e-10,
          `mathieuSePrime${tag}`,
          1e-10
        );
      }
    }
  });

  it('parabolicCylinderD (incl. large |x|), parabolicCylinderDPrime, and pbdv match scipy.special.pbdv', () => {
    for (const row of oracle.pbdv) {
      const tag = `(${row.v}, ${row.x})`;
      const [d, dp] = pbdv(row.v, row.x);
      assertRealClose(d, row.d, 1e-9, `pbdv[0]${tag}`, 1e-12);
      assertRealClose(dp, row.dp, 1e-9, `pbdv[1]${tag}`, 1e-12);
      assertRealClose(
        parabolicCylinderD(row.v, row.x),
        row.d,
        1e-9,
        `parabolicCylinderD${tag}`,
        1e-12
      );
      assertRealClose(
        parabolicCylinderDPrime(row.v, row.x),
        row.dp,
        1e-9,
        `parabolicCylinderDPrime${tag}`,
        1e-12
      );
    }
    expect(Number.isNaN(parabolicCylinderDPrime(NaN, 1))).toBe(true);
  });

  it('proRad1 and spheroidalRadialPrime match scipy.special.pro_rad1', () => {
    for (const row of oracle.proRad1) {
      const tag = `(${row.m}, ${row.n}, ${row.c}, ${row.xi})`;
      const [r, rp] = proRad1(row.m, row.n, row.c, row.xi);
      assertRealClose(r, row.r, 1e-9, `proRad1[0]${tag}`, 1e-11);
      assertRealClose(rp, row.rp, 1e-9, `proRad1[1]${tag}`, 1e-11);
      // spheroidalRadialPrime is consistent with finite difference of spheroidalRadial
      const h = 1e-6;
      const fd =
        (spheroidalRadial(row.m, row.n, row.c, row.xi + h) -
          spheroidalRadial(row.m, row.n, row.c, row.xi - h)) /
        (2 * h);
      assertRealClose(
        spheroidalRadialPrime(row.m, row.n, row.c, row.xi),
        fd,
        1e-5,
        `spheroidalRadialPrime${tag}`,
        1e-10
      );
    }
  });
});

describe('#1627 Associated Legendre: legendreP(n, m, x), MATLAB legendre, SciPy assocLegendreP', () => {
  it('assocLegendreP matches scipy.special.assoc_legendre_p across norm, branchCut, and diffN', () => {
    for (const row of oracle.assocLegendre) {
      const tag = `(${row.n}, ${row.m}, ${row.x}, norm=${row.norm}, bc=${row.branchCut}, diffN=${row.diffN})`;
      const actual = assocLegendreP(row.n, row.m, row.x, {
        norm: row.norm,
        branchCut: row.branchCut === 3 ? 3 : 2,
        diffN: row.diffN === 2 ? 2 : row.diffN === 1 ? 1 : 0,
      });
      if (Array.isArray(row.val)) {
        expect(Array.isArray(actual), `${tag} should return array`).toBe(true);
        if (Array.isArray(actual)) {
          expect(actual.length).toBe(row.val.length);
          for (let i = 0; i < row.val.length; i++) {
            assertRealClose(actual[i], row.val[i], 1e-11, `${tag}[${i}]`);
          }
        }
      } else {
        assertRealClose(actual, row.val, 1e-11, tag);
      }
    }
  });

  it('3-argument legendreP(n, m, x) and MATLAB legendre(n, x, norm) match Ferrers & normalizations', () => {
    // 3-arg legendreP(2, 1, 0.5) = -3 * x * sqrt(1 - x^2) = -1.5 * sqrt(0.75)
    assertRealClose(legendreP(2, 1, 0.5), -1.5 * Math.sqrt(0.75), 1e-13, 'legendreP(2, 1, 0.5)');
    const arr = legendreP(2, 1, new Float64Array([0, 0.5]));
    expect(arr).toBeInstanceOf(Float64Array);

    // MATLAB legendre(n, x, norm) returns m = 0..n
    const unnorm = legendre(2, 0.5);
    expect(Array.isArray(unnorm)).toBe(true);
    if (Array.isArray(unnorm)) {
      expect(unnorm.length).toBe(3);
      assertRealClose(unnorm[0], -0.125, 1e-13, 'legendre(2, 0.5)[0]');
      assertRealClose(unnorm[1], -1.5 * Math.sqrt(0.75), 1e-13, 'legendre(2, 0.5)[1]');
      assertRealClose(unnorm[2], 3 * 0.75, 1e-13, 'legendre(2, 0.5)[2]');
    }
    const sch = legendre(2, 0.5, 'sch');
    if (Array.isArray(sch)) {
      // Schmidt semi-normalized m=0 equals unnormalized; m=1 has (-1)^1 removed? Check magnitude:
      // MATLAB 'sch' has sign (-1)^m removed: S_n^m = sqrt(2*(n-m)!/(n+m)!) * (-1)^m * P_n^m(x)
      assertRealClose(sch[0], -0.125, 1e-13, 'legendre sch m=0');
      expect(Math.abs(expectReal(sch[1]))).toBeCloseTo(
        Math.sqrt(2 / 6) * 1.5 * Math.sqrt(0.75),
        12
      );
    }
    const norm = legendre(2, 0.5, 'norm');
    if (Array.isArray(norm)) {
      assertRealClose(
        norm[1],
        expectReal(assocLegendreP(2, 1, 0.5, { norm: true })),
        1e-12,
        'legendre norm m=1'
      );
    }
    // Array x returns (n+1) x len matrix
    const mat = legendre(2, new Float64Array([0, 0.5]));
    expect(Array.isArray(mat)).toBe(true);
    if (Array.isArray(mat)) {
      expect(mat.length).toBe(3);
    }
    expect(() => Reflect.apply(legendre, undefined, [2, 0.5, 'bogus'])).toThrow(RangeError);
    expect(Number.isNaN(expectReal(assocLegendreP(2, 1, NaN)))).toBe(true);
  });
});
