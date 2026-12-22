/**
 * Reference-element Gauss quadrature rules and Lagrange P1/P2 shape functions
 * for 1-D segments, 2-D triangles, and 3-D tetrahedra.
 *
 * @packageDocumentation
 */

/** 1-D Gauss-Legendre rule on `[0, 1]`: `{ xi, w }` with weights summing to 1. */
export interface GaussRule1D {
  readonly xi: number;
  readonly w: number;
}

/** 2-D Gauss quadrature point on the reference triangle `{(xi, eta) >= 0, xi+eta <= 1}` (area 1/2). */
export interface GaussRule2D {
  readonly xi: number;
  readonly eta: number;
  /** Weight normalized to reference triangle area `1/2` (weights sum to `0.5`). */
  readonly w: number;
}

/** 3-D Gauss quadrature point on the reference tetrahedron (volume `1/6`). */
export interface GaussRule3D {
  readonly xi: number;
  readonly eta: number;
  readonly zeta: number;
  /** Weight normalized to reference tetrahedron volume `1/6` (weights sum to `1/6`). */
  readonly w: number;
}

/** 3-point Gauss-Legendre quadrature on `[0, 1]` (exact up to polynomial degree 5). */
export const GAUSS_1D_3: readonly GaussRule1D[] = [
  { xi: 0.5 * (1 - Math.sqrt(3 / 5)), w: 5 / 18 },
  { xi: 0.5, w: 8 / 18 },
  { xi: 0.5 * (1 + Math.sqrt(3 / 5)), w: 5 / 18 },
];

/** 3-point Dunavant quadrature on the reference triangle (exact up to degree 2). */
export const GAUSS_TRI_3: readonly GaussRule2D[] = [
  { xi: 1 / 6, eta: 1 / 6, w: 1 / 6 },
  { xi: 2 / 3, eta: 1 / 6, w: 1 / 6 },
  { xi: 1 / 6, eta: 2 / 3, w: 1 / 6 },
];

/** 7-point Dunavant quadrature on the reference triangle (exact up to degree 5). */
const A1 = (6 - Math.sqrt(15)) / 21;
const B1 = (9 + 2 * Math.sqrt(15)) / 21;
const A2 = (6 + Math.sqrt(15)) / 21;
const B2 = (9 - 2 * Math.sqrt(15)) / 21;
const W0 = 9 / 80;
const W1 = (155 - Math.sqrt(15)) / 2400;
const W2 = (155 + Math.sqrt(15)) / 2400;

export const GAUSS_TRI_7: readonly GaussRule2D[] = [
  { xi: 1 / 3, eta: 1 / 3, w: W0 },
  { xi: A1, eta: A1, w: W1 },
  { xi: B1, eta: A1, w: W1 },
  { xi: A1, eta: B1, w: W1 },
  { xi: A2, eta: A2, w: W2 },
  { xi: B2, eta: A2, w: W2 },
  { xi: A2, eta: B2, w: W2 },
];

/** 4-point Keast/Hammer quadrature on the reference tetrahedron (exact up to degree 2). */
const TET_A = (5 - Math.sqrt(5)) / 20;
const TET_B = (5 + 3 * Math.sqrt(5)) / 20;

export const GAUSS_TET_4: readonly GaussRule3D[] = [
  { xi: TET_A, eta: TET_A, zeta: TET_A, w: 1 / 24 },
  { xi: TET_B, eta: TET_A, zeta: TET_A, w: 1 / 24 },
  { xi: TET_A, eta: TET_B, zeta: TET_A, w: 1 / 24 },
  { xi: TET_A, eta: TET_A, zeta: TET_B, w: 1 / 24 },
];

/** 5-point Keast quadrature on the reference tetrahedron (exact up to degree 3). */
export const GAUSS_TET_5: readonly GaussRule3D[] = [
  { xi: 1 / 4, eta: 1 / 4, zeta: 1 / 4, w: -4 / 30 },
  { xi: 1 / 6, eta: 1 / 6, zeta: 1 / 6, w: 9 / 120 },
  { xi: 1 / 2, eta: 1 / 6, zeta: 1 / 6, w: 9 / 120 },
  { xi: 1 / 6, eta: 1 / 2, zeta: 1 / 6, w: 9 / 120 },
  { xi: 1 / 6, eta: 1 / 6, zeta: 1 / 2, w: 9 / 120 },
];

/**
 * 14-point symmetric positive-weight quadrature on the reference tetrahedron
 * (exact up to degree 5, required for exact P2 quadratic mass/reaction matrices).
 */
const TET14_A1 = 0.09273525031089123;
const TET14_B1 = 1 - 3 * TET14_A1;
const TET14_W1 = 0.07349304311636194 / 6;
const TET14_A2 = 0.31088591926330061;
const TET14_B2 = 1 - 3 * TET14_A2;
const TET14_W2 = 0.11268792571801585 / 6;
const TET14_C1 = 0.04550370412564965;
const TET14_C2 = 0.5 - TET14_C1;
const TET14_W3 = 0.04254602077708147 / 6;

export const GAUSS_TET_14: readonly GaussRule3D[] = [
  { xi: TET14_A1, eta: TET14_A1, zeta: TET14_A1, w: TET14_W1 },
  { xi: TET14_B1, eta: TET14_A1, zeta: TET14_A1, w: TET14_W1 },
  { xi: TET14_A1, eta: TET14_B1, zeta: TET14_A1, w: TET14_W1 },
  { xi: TET14_A1, eta: TET14_A1, zeta: TET14_B1, w: TET14_W1 },
  { xi: TET14_A2, eta: TET14_A2, zeta: TET14_A2, w: TET14_W2 },
  { xi: TET14_B2, eta: TET14_A2, zeta: TET14_A2, w: TET14_W2 },
  { xi: TET14_A2, eta: TET14_B2, zeta: TET14_A2, w: TET14_W2 },
  { xi: TET14_A2, eta: TET14_A2, zeta: TET14_B2, w: TET14_W2 },
  { xi: TET14_C1, eta: TET14_C1, zeta: TET14_C2, w: TET14_W3 },
  { xi: TET14_C1, eta: TET14_C2, zeta: TET14_C1, w: TET14_W3 },
  { xi: TET14_C2, eta: TET14_C1, zeta: TET14_C1, w: TET14_W3 },
  { xi: TET14_C2, eta: TET14_C2, zeta: TET14_C1, w: TET14_W3 },
  { xi: TET14_C2, eta: TET14_C1, zeta: TET14_C2, w: TET14_W3 },
  { xi: TET14_C1, eta: TET14_C2, zeta: TET14_C2, w: TET14_W3 },
];

/**
 * Evaluate 2-D P1 (3-node) or P2 (6-node) Lagrange shape functions and reference
 * gradients at `(xi, eta)`.
 *
 * Node ordering for P2 matches MATLAB PDE Toolbox:
 * `[v0, v1, v2, mid(v0,v1), mid(v1,v2), mid(v2,v0)]`.
 */
export function triShapeFunctions(
  order: 'linear' | 'quadratic',
  xi: number,
  eta: number
): { N: number[]; dNdXi: number[]; dNdEta: number[] } {
  const l0 = 1 - xi - eta;
  const l1 = xi;
  const l2 = eta;
  if (order === 'linear') {
    return {
      N: [l0, l1, l2],
      dNdXi: [-1, 1, 0],
      dNdEta: [-1, 0, 1],
    };
  }
  return {
    N: [
      l0 * (2 * l0 - 1),
      l1 * (2 * l1 - 1),
      l2 * (2 * l2 - 1),
      4 * l0 * l1,
      4 * l1 * l2,
      4 * l2 * l0,
    ],
    dNdXi: [1 - 4 * l0, 4 * l1 - 1, 0, 4 * (l0 - l1), 4 * l2, -4 * l2],
    dNdEta: [1 - 4 * l0, 0, 4 * l2 - 1, -4 * l1, 4 * l1, 4 * (l0 - l2)],
  };
}

/**
 * Evaluate 3-D P1 (4-node) or P2 (10-node) Lagrange shape functions and reference
 * gradients at `(xi, eta, zeta)`.
 *
 * Node ordering for P2:
 * `[v0, v1, v2, v3, m01, m12, m20, m03, m13, m23]`.
 */
export function tetShapeFunctions(
  order: 'linear' | 'quadratic',
  xi: number,
  eta: number,
  zeta: number
): { N: number[]; dNdXi: number[]; dNdEta: number[]; dNdZeta: number[] } {
  const l0 = 1 - xi - eta - zeta;
  const l1 = xi;
  const l2 = eta;
  const l3 = zeta;
  if (order === 'linear') {
    return {
      N: [l0, l1, l2, l3],
      dNdXi: [-1, 1, 0, 0],
      dNdEta: [-1, 0, 1, 0],
      dNdZeta: [-1, 0, 0, 1],
    };
  }
  return {
    N: [
      l0 * (2 * l0 - 1),
      l1 * (2 * l1 - 1),
      l2 * (2 * l2 - 1),
      l3 * (2 * l3 - 1),
      4 * l0 * l1,
      4 * l1 * l2,
      4 * l2 * l0,
      4 * l0 * l3,
      4 * l1 * l3,
      4 * l2 * l3,
    ],
    dNdXi: [1 - 4 * l0, 4 * l1 - 1, 0, 0, 4 * (l0 - l1), 4 * l2, -4 * l2, -4 * l3, 4 * l3, 0],
    dNdEta: [1 - 4 * l0, 0, 4 * l2 - 1, 0, -4 * l1, 4 * l1, 4 * (l0 - l2), -4 * l3, 0, 4 * l3],
    dNdZeta: [1 - 4 * l0, 0, 0, 4 * l3 - 1, -4 * l1, 0, -4 * l2, 4 * (l0 - l3), 4 * l1, 4 * l2],
  };
}

/**
 * Evaluate 1-D edge shape functions on `[0, 1]` for boundary integration.
 * Linear: `[1 - s, s]`. Quadratic: `[(1-s)(1-2s), s(2s-1), 4s(1-s)]` (`[v0, v1, mid]`).
 */
export function edgeShapeFunctions(order: 'linear' | 'quadratic', s: number): number[] {
  const l0 = 1 - s;
  const l1 = s;
  if (order === 'linear') {
    return [l0, l1];
  }
  return [l0 * (2 * l0 - 1), l1 * (2 * l1 - 1), 4 * l0 * l1];
}
