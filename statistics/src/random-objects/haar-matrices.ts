/**
 * Haar-distributed random matrices: the QR factorization of a Gaussian matrix with a positive
 * diagonal of R, by Gram-Schmidt with a second pass (Mezzadri, 2007). A matrix is a list of
 * columns; a complex column has the real and the imaginary parts in two arrays.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';

/** A complex column vector. */
interface ComplexColumn {
  re: Float64Array;
  im: Float64Array;
}

const gaussianVector = (n: number, rng: () => number): Float64Array =>
  Float64Array.from({ length: n }, () => normalSampleRng(rng));

/** Subtract from `v` its projection on the unit vector `q`. */
function project(v: ComplexColumn, q: ComplexColumn): void {
  let re = 0;
  let im = 0;
  for (let i = 0; i < v.re.length; i++) {
    re += q.re[i] * v.re[i] + q.im[i] * v.im[i];
    im += q.re[i] * v.im[i] - q.im[i] * v.re[i];
  }
  for (let i = 0; i < v.re.length; i++) {
    v.re[i] -= re * q.re[i] - im * q.im[i];
    v.im[i] -= re * q.im[i] + im * q.re[i];
  }
}

function normalize(v: ComplexColumn): void {
  let sum = 0;
  for (let i = 0; i < v.re.length; i++) sum += v.re[i] ** 2 + v.im[i] ** 2;
  const scale = 1 / Math.sqrt(sum);
  for (let i = 0; i < v.re.length; i++) {
    v.re[i] *= scale;
    v.im[i] *= scale;
  }
}

/** Rows of complex numbers from columns. */
function toRows(columns: readonly ComplexColumn[]): Complex[][] {
  return columns[0].re.length === 0
    ? []
    : Array.from(columns[0].re, (_, i) => columns.map((c) => new Complex(c.re[i], c.im[i])));
}

/** Haar-distributed orthogonal matrix of order `n` (both signs of the determinant occur). */
export function haarOrthogonal(n: number, rng: () => number): number[][] {
  const columns: Float64Array[] = [];
  for (let j = 0; j < n; j++) {
    const v = gaussianVector(n, rng);
    for (let pass = 0; pass < 2; pass++) {
      for (const q of columns) {
        let dot = 0;
        for (let i = 0; i < n; i++) dot += q[i] * v[i];
        for (let i = 0; i < n; i++) v[i] -= dot * q[i];
      }
    }
    const scale = 1 / Math.sqrt(v.reduce((acc, x) => acc + x * x, 0));
    columns.push(v.map((x) => x * scale));
  }
  return Array.from({ length: n }, (_, i) => columns.map((c) => c[i]));
}

/** Haar-distributed unitary matrix of order `n`. */
export function haarUnitary(n: number, rng: () => number): Complex[][] {
  const columns: ComplexColumn[] = [];
  for (let j = 0; j < n; j++) {
    const v = { re: gaussianVector(n, rng), im: gaussianVector(n, rng) };
    for (let pass = 0; pass < 2; pass++) for (const q of columns) project(v, q);
    normalize(v);
    columns.push(v);
  }
  return toRows(columns);
}

/** `J conj(v)` with `J = [[0, -I], [I, 0]]`: the second column of a quaternion column. */
function quaternionPartner(v: ComplexColumn): ComplexColumn {
  const size = v.re.length;
  const n = size / 2;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0; i < n; i++) {
    re[i] = -v.re[i + n];
    im[i] = v.im[i + n];
    re[i + n] = v.re[i];
    im[i + n] = -v.im[i];
  }
  return { re, im };
}

/**
 * Haar-distributed matrix of the compact symplectic group `USp(2n)`: unitary of order `2n` with
 * `U^T J U = J` for `J = [[0, -I], [I, 0]]`.
 */
export function haarSymplectic(n: number, rng: () => number): Complex[][] {
  const first: ComplexColumn[] = [];
  const second: ComplexColumn[] = [];
  for (let j = 0; j < n; j++) {
    const v = { re: gaussianVector(2 * n, rng), im: gaussianVector(2 * n, rng) };
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < j; k++) {
        project(v, first[k]);
        project(v, second[k]);
      }
    }
    normalize(v);
    first.push(v);
    second.push(quaternionPartner(v));
  }
  return toRows([...first, ...second]);
}

/** `A^T B` for complex matrices of the same order. */
export function transposeTimes(
  a: readonly (readonly Complex[])[],
  b: readonly (readonly Complex[])[]
): Complex[][] {
  const n = a.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_unused, j) => {
      let re = 0;
      let im = 0;
      for (let k = 0; k < n; k++) {
        const x = a[k][i];
        const y = b[k][j];
        re += x.re * y.re - x.im * y.im;
        im += x.re * y.im + x.im * y.re;
      }
      return new Complex(re, im);
    })
  );
}
