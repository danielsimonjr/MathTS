/**
 * mathjs 15.3.0 `eigs` of a real symmetric matrix (`function/matrix/eigs/realSymmetric.js`),
 * ported statement for statement: the classical Jacobi rotation on the largest off-diagonal
 * entry, and a selection sort of the eigenvalues by absolute value.
 *
 * The BigNumber branch of mathjs compares BigNumbers with the JavaScript `<` and `>=`
 * operators (`abs(maxMij) < abs(Mij[i][j])`), which compare their decimal strings. The port
 * keeps those comparisons (`js-operators.ts`), because they decide the pivot and the order of
 * the result.
 */
import { clone } from '@danielsimonjr/mathts-core/internal';
import { jsGreaterOrEqual, jsLess, jsLessOrEqual, jsNumber } from './js-operators.js';
import type { Binary, Fn, Scalar, Unary } from './types.js';

interface Dependencies {
  config: { relTol: number };
  addScalar: Binary;
  subtract: Binary;
  abs: Unary;
  atan: Unary;
  cos: Unary;
  sin: Unary;
  multiplyScalar: Binary;
  inv: Unary;
  bignumber: Fn;
  multiply: Fn;
  add: Fn;
}

/** The result of the symmetric solver. */
export interface SymmetricResult {
  values: Scalar[];
  eigenvectors?: { value: Scalar; vector: Scalar[] }[];
}

type Pivot = [[number, number], Scalar];

interface DecimalLike {
  acos(): { div(n: number): Scalar };
}

/**
 * mathjs 15.3.0 `function/matrix/eigs/realSymmetric.js`: the eigenvalues and eigenvectors of
 * a real symmetric matrix by Jacobi rotations, ported statement for statement.
 */
export function createRealSymmetric({
  config,
  addScalar,
  subtract,
  abs,
  atan,
  cos,
  sin,
  multiplyScalar,
  inv,
  bignumber,
  multiply,
  add,
}: Dependencies) {
  /**
   * The eigenvalues, and unless switched off the eigenvectors, of a real symmetric matrix.
   *
   * @param arr the matrix to find eigenvalues of
   * @param _N size of arr (unused, as in mathjs)
   * @param prec precision, anything lower will be considered zero
   * @param type the type of the matrix entries
   * @param computeVectors should we find eigenvectors?
   */
  function main(
    arr: Scalar[][],
    _N: number,
    prec: unknown = config.relTol,
    type?: string,
    computeVectors?: boolean
  ): SymmetricResult {
    if (type === 'number') {
      return diag(arr as number[][], prec, computeVectors);
    }

    if (type === 'BigNumber') {
      return diagBig(arr, prec, computeVectors);
    }

    throw TypeError('Unsupported data type: ' + type);
  }

  // diagonalization implementation for number (efficient)
  function diag(xArg: number[][], precision: unknown, computeVectors?: boolean): SymmetricResult {
    let x = xArg;
    const N = x.length;
    const e0 = Math.abs(jsNumber(precision) / N);
    let psi: number;
    let Sij: number[][] | undefined;
    if (computeVectors) {
      Sij = new Array<number[]>(N);
      // Sij is Identity Matrix
      for (let i = 0; i < N; i++) {
        Sij[i] = Array<number>(N).fill(0);
        Sij[i][i] = 1.0;
      }
    }
    // initial error
    let Vab = getAij(x);
    while (Math.abs(Vab[1]) >= Math.abs(e0)) {
      const i = Vab[0][0];
      const j = Vab[0][1];
      psi = getTheta(x[i][i], x[j][j], x[i][j]);
      x = x1(x, psi, i, j);
      if (Sij) Sij = Sij1(Sij, psi, i, j);
      Vab = getAij(x);
    }
    const Ei = Array<number>(N).fill(0); // eigenvalues
    for (let i = 0; i < N; i++) {
      Ei[i] = x[i][i];
    }
    return sorting(clone(Ei), Sij, computeVectors);
  }

  // diagonalization implementation for bigNumber
  function diagBig(
    xArg: Scalar[][],
    precision: unknown,
    computeVectors?: boolean
  ): SymmetricResult {
    let x = xArg;
    const N = x.length;
    const e0 = abs(jsNumber(precision) / N);
    let psi: Scalar;
    let Sij: Scalar[][] | undefined;
    if (computeVectors) {
      Sij = new Array<Scalar[]>(N);
      // Sij is Identity Matrix
      for (let i = 0; i < N; i++) {
        Sij[i] = Array<Scalar>(N).fill(0);
        Sij[i][i] = 1.0;
      }
    }
    // initial error
    let Vab = getAijBig(x);
    while (jsGreaterOrEqual(abs(Vab[1]), abs(e0))) {
      const i = Vab[0][0];
      const j = Vab[0][1];
      psi = getThetaBig(x[i][i], x[j][j], x[i][j]);
      x = x1Big(x, psi, i, j);
      if (Sij) Sij = Sij1Big(Sij, psi, i, j);
      Vab = getAijBig(x);
    }
    const Ei = Array<Scalar>(N).fill(0); // eigenvalues
    for (let i = 0; i < N; i++) {
      Ei[i] = x[i][i];
    }
    // return [clone(Ei), clone(Sij)]
    return sorting(clone(Ei), Sij, computeVectors);
  }

  // get angle
  function getTheta(aii: number, ajj: number, aij: number): number {
    const denom = ajj - aii;
    if (Math.abs(denom) <= config.relTol) {
      return Math.PI / 4.0;
    } else {
      return 0.5 * Math.atan((2.0 * aij) / (ajj - aii));
    }
  }

  // get angle
  function getThetaBig(aii: Scalar, ajj: Scalar, aij: Scalar): Scalar {
    const denom = subtract(ajj, aii);
    if (jsLessOrEqual(abs(denom), config.relTol)) {
      return (bignumber(-1) as DecimalLike).acos().div(4);
    } else {
      return multiplyScalar(0.5, atan(multiply(2.0, aij, inv(denom))));
    }
  }

  // update eigvec
  function Sij1(Sij: number[][], theta: number, i: number, j: number): number[][] {
    const N = Sij.length;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const Ski = Array<number>(N).fill(0);
    const Skj = Array<number>(N).fill(0);
    for (let k = 0; k < N; k++) {
      Ski[k] = c * Sij[k][i] - s * Sij[k][j];
      Skj[k] = s * Sij[k][i] + c * Sij[k][j];
    }
    for (let k = 0; k < N; k++) {
      Sij[k][i] = Ski[k];
      Sij[k][j] = Skj[k];
    }
    return Sij;
  }

  // update eigvec for overlap
  function Sij1Big(Sij: Scalar[][], theta: Scalar, i: number, j: number): Scalar[][] {
    const N = Sij.length;
    const c = cos(theta);
    const s = sin(theta);
    const Ski = Array<Scalar>(N).fill(bignumber(0));
    const Skj = Array<Scalar>(N).fill(bignumber(0));
    for (let k = 0; k < N; k++) {
      Ski[k] = subtract(multiplyScalar(c, Sij[k][i]), multiplyScalar(s, Sij[k][j]));
      Skj[k] = addScalar(multiplyScalar(s, Sij[k][i]), multiplyScalar(c, Sij[k][j]));
    }
    for (let k = 0; k < N; k++) {
      Sij[k][i] = Ski[k];
      Sij[k][j] = Skj[k];
    }
    return Sij;
  }

  // update matrix
  function x1Big(Hij: Scalar[][], theta: Scalar, i: number, j: number): Scalar[][] {
    const N = Hij.length;
    const c = bignumber(cos(theta));
    const s = bignumber(sin(theta));
    const c2 = multiplyScalar(c, c);
    const s2 = multiplyScalar(s, s);
    const Aki = Array<Scalar>(N).fill(bignumber(0));
    const Akj = Array<Scalar>(N).fill(bignumber(0));
    // 2cs Hij
    const csHij = multiply(bignumber(2), c, s, Hij[i][j]);
    //  Aii
    const Aii = addScalar(
      subtract(multiplyScalar(c2, Hij[i][i]), csHij),
      multiplyScalar(s2, Hij[j][j])
    );
    const Ajj = add(multiplyScalar(s2, Hij[i][i]), csHij, multiplyScalar(c2, Hij[j][j]));
    // 0  to i
    for (let k = 0; k < N; k++) {
      Aki[k] = subtract(multiplyScalar(c, Hij[i][k]), multiplyScalar(s, Hij[j][k]));
      Akj[k] = addScalar(multiplyScalar(s, Hij[i][k]), multiplyScalar(c, Hij[j][k]));
    }
    // Modify Hij
    Hij[i][i] = Aii;
    Hij[j][j] = Ajj;
    Hij[i][j] = bignumber(0);
    Hij[j][i] = bignumber(0);
    // 0  to i
    for (let k = 0; k < N; k++) {
      if (k !== i && k !== j) {
        Hij[i][k] = Aki[k];
        Hij[k][i] = Aki[k];
        Hij[j][k] = Akj[k];
        Hij[k][j] = Akj[k];
      }
    }
    return Hij;
  }

  // update matrix
  function x1(Hij: number[][], theta: number, i: number, j: number): number[][] {
    const N = Hij.length;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const c2 = c * c;
    const s2 = s * s;
    const Aki = Array<number>(N).fill(0);
    const Akj = Array<number>(N).fill(0);
    //  Aii
    const Aii = c2 * Hij[i][i] - 2 * c * s * Hij[i][j] + s2 * Hij[j][j];
    const Ajj = s2 * Hij[i][i] + 2 * c * s * Hij[i][j] + c2 * Hij[j][j];
    // 0  to i
    for (let k = 0; k < N; k++) {
      Aki[k] = c * Hij[i][k] - s * Hij[j][k];
      Akj[k] = s * Hij[i][k] + c * Hij[j][k];
    }
    // Modify Hij
    Hij[i][i] = Aii;
    Hij[j][j] = Ajj;
    Hij[i][j] = 0;
    Hij[j][i] = 0;
    // 0  to i
    for (let k = 0; k < N; k++) {
      if (k !== i && k !== j) {
        Hij[i][k] = Aki[k];
        Hij[k][i] = Aki[k];
        Hij[j][k] = Akj[k];
        Hij[k][j] = Akj[k];
      }
    }
    return Hij;
  }

  // get max off-diagonal value from Upper Diagonal
  function getAij(Mij: number[][]): [[number, number], number] {
    const N = Mij.length;
    let maxMij = 0;
    let maxIJ: [number, number] = [0, 1];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (Math.abs(maxMij) < Math.abs(Mij[i][j])) {
          maxMij = Math.abs(Mij[i][j]);
          maxIJ = [i, j];
        }
      }
    }
    return [maxIJ, maxMij];
  }

  // get max off-diagonal value from Upper Diagonal
  function getAijBig(Mij: Scalar[][]): Pivot {
    const N = Mij.length;
    let maxMij: Scalar = 0;
    let maxIJ: [number, number] = [0, 1];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (jsLess(abs(maxMij), abs(Mij[i][j]))) {
          maxMij = abs(Mij[i][j]);
          maxIJ = [i, j];
        }
      }
    }
    return [maxIJ, maxMij];
  }

  // sort results
  function sorting(
    E: Scalar[],
    S: Scalar[][] | undefined,
    computeVectors?: boolean
  ): SymmetricResult {
    const N = E.length;
    const values = Array<Scalar>(N);
    let vecs: Scalar[][] | undefined;
    if (computeVectors) {
      vecs = Array<Scalar[]>(N);
      for (let k = 0; k < N; k++) {
        vecs[k] = Array<Scalar>(N);
      }
    }
    for (let i = 0; i < N; i++) {
      let minID = 0;
      let minE = E[0];
      for (let j = 0; j < E.length; j++) {
        if (jsLess(abs(E[j]), abs(minE))) {
          minID = j;
          minE = E[minID];
        }
      }
      values[i] = E.splice(minID, 1)[0];
      if (vecs && S) {
        for (let k = 0; k < N; k++) {
          vecs[i][k] = S[k][minID];
          S[k].splice(minID, 1);
        }
      }
    }
    if (!vecs) return { values };
    const eigenvectors = vecs.map((vector, i) => ({ value: values[i], vector }));
    return { values, eigenvectors };
  }

  return main;
}
