/**
 * Linearization of input-affine systems by feedback, by a change of states, and by Carleman
 * embedding, and asymptotic output tracking.
 *
 * @packageDocumentation
 */

import {
  type Expr,
  evalExprReal,
  parseExpr,
  renderExpr,
  substituteExpr,
  symExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { StateSpaceModel } from '../../../../functions/src/control/models.js';
import type { ControlComplexInput } from '../../../../functions/src/control/types.js';
import {
  invertMatrix,
  matrixRankTol,
  mulMat,
  polyFromRootsReal,
  toComplexPoint,
  zerosMat,
} from '../../../../functions/src/control/linalg-helpers.js';
import { integrate } from '../symbolic-core/calculus.js';
import {
  AffineStateSpaceModel,
  NonlinearStateSpaceModel,
  type RelativeOrderData,
  type ControlModelInput,
  relativeOrderData,
  toAffineModel,
} from './nonlinear-models.js';
import {
  ZERO,
  applyMatrix,
  evaluateAll,
  inverseMatrix,
  jacobianOf,
  lieBracket,
  literal,
  minus,
  multiplyMatrix,
  partial,
  productExpr,
  sum,
  tidy,
  vanishes,
} from './vector-fields.js';

/** Result of {@link feedbackLinearize}. */
export interface FeedbackLinearization {
  /** Vector relative order of the outputs. */
  relativeOrders: number[];
  /** New coordinates: each output with its derivatives below the relative order. */
  coordinates: string[];
  /** Decoupling matrix `A(x)` of `y^(r) = ... + A(x) u`. */
  decouplingMatrix: string[][];
  /** Drift part `alpha(x)` of the control law `u = alpha(x) + beta(x) v`. */
  alpha: string[];
  /** Input part `beta(x)` of the control law. */
  beta: string[][];
  /** Linear system from `v` to `y`: one chain of integrators per output. */
  linearSystem: StateSpaceModel;
  /** Dimension of the internal dynamics that the coordinates do not describe. */
  residualOrder: number;
  /** New coordinates at a state. */
  toLinear(x: readonly number[]): number[];
  /** Control `u` for a state and a new input `v`. */
  control(x: readonly number[], v: readonly number[]): number[];
}

/** Result of {@link stateTransformationLinearize}. */
export interface StateTransformationLinearization {
  /** Coordinates `z = T(x)`; undefined when the integrals have no closed form. */
  coordinates?: string[];
  /** Linear system `z' = A z + B u`; its outputs are exact when `outputLinear` holds. */
  linearSystem: StateSpaceModel;
  /** Whether the outputs are linear in the new coordinates too. */
  outputLinear: boolean;
  /** New coordinates at a state, from the closed form or by quadrature. */
  toLinear(x: readonly number[]): number[];
}

/** Result of {@link carlemanLinearize}. */
export interface CarlemanLinearization {
  /** Exponents of the monomials, one row per new state. */
  exponents: number[][];
  /** Monomials in the deviations from the operating point. */
  monomials: string[];
  /** Bilinear model `z' = A z + sum_j u_j N_j z + B u`, `y = C z + sum_j u_j M_j z + D u + y0`. */
  model: AffineStateSpaceModel;
  /** Linear part of the state equations. */
  A: number[][];
  /** Bilinear matrices, one per input. */
  N: number[][][];
  /** Input matrix. */
  B: number[][];
  /** Output matrix. */
  C: number[][];
  /** Feedthrough matrix. */
  D: number[][];
}

/** Result of {@link asymptoticOutputTracker}. */
export interface OutputTracker {
  /** Vector relative order of the outputs. */
  relativeOrders: number[];
  /** Control law, one expression in the states and the time `t` per input. */
  control: string[];
  /** Closed loop without inputs, for simulation. */
  closedLoop: NonlinearStateSpaceModel;
  /** Dimension of the internal dynamics, which must be stable. */
  residualOrder: number;
  /** Control at a state and a time. */
  evaluate(x: readonly number[], t: number): number[];
}

interface Decoupled {
  sys: AffineStateSpaceModel;
  data: RelativeOrderData[];
  decoupling: Expr[][];
  beta: Expr[][];
  /** `L_a^r c` per output. */
  drift: Expr[];
}

/** Decoupling matrix and its inverse for a square system. */
function decouple(input: ControlModelInput, name: string): Decoupled {
  const sys = toAffineModel(input, name);
  if (sys.states === 0) throw new RangeError(`${name}: the system must have states`);
  if (sys.inputs !== sys.outputs) {
    throw new RangeError(`${name}: the system must have as many inputs as outputs`);
  }
  const data = relativeOrderData(sys, name);
  if (data.some((d) => !Number.isFinite(d.order))) {
    throw new RangeError(`${name}: an output does not depend on the inputs`);
  }
  const decoupling = data.map((d) => d.gains);
  const beta = inverseMatrix(decoupling);
  const at = sys.scope(sys.initialState, sys.operatingInput);
  if (beta === undefined || beta.some((r) => evaluateAll(r, at).some((v) => !Number.isFinite(v)))) {
    throw new RangeError(
      `${name}: the decoupling matrix is singular, so the vector relative order is undefined`
    );
  }
  return { sys, data, decoupling, beta, drift: data.map((d) => d.lie[d.order]) };
}

const text = (M: readonly (readonly Expr[])[]): string[][] =>
  M.map((r) => r.map((e) => renderExpr(e)));

/**
 * Input-output linearization by feedback and a change of states (Mathematica
 * `FeedbackLinearize`).
 *
 * For a continuous model that is affine in its inputs, the law `u = alpha(x) + beta(x) v`
 * makes each output a chain of `r_i` integrators driven by `v_i`, where `r` is the vector
 * relative order. When the orders add up to the number of states, the whole model becomes
 * linear; else `residualOrder` counts the internal dynamics, which must be stable for the law
 * to be usable.
 *
 * @param sys - Square affine or linear model
 * @returns Coordinates, control law and linear system
 *
 * @example
 * feedbackLinearize(affineStateSpaceModel(
 *   { a: ['x2', 'sin(x1)'], b: [['0'], ['1']], c: ['x1'] }, ['x1', 'x2']
 * )).alpha; // => ['-sin(x1)']
 */
export function feedbackLinearize(sys: ControlModelInput): FeedbackLinearization {
  const name = 'feedbackLinearize';
  const d = decouple(sys, name);
  const orders = d.data.map((r) => r.order);
  const coordinates = d.data.flatMap((r) => r.lie.slice(0, r.order));
  const alpha = applyMatrix(
    d.beta,
    d.drift.map((e) => tidy(productExpr([literal(-1), e])))
  );
  const n = coordinates.length;
  const p = orders.length;
  const A = zerosMat(n, n);
  const B = zerosMat(n, p);
  const C = zerosMat(p, n);
  const D = zerosMat(p, p);
  let at = 0;
  orders.forEach((r, i) => {
    if (r === 0) D[i][i] = 1;
    else {
      for (let k = 0; k + 1 < r; k++) A[at + k][at + k + 1] = 1;
      B[at + r - 1][i] = 1;
      C[i][at] = 1;
    }
    at += r;
  });
  const { sys: model } = d;
  const scope = (x: readonly number[]): Record<string, number> => {
    if (x.length !== model.states) {
      throw new RangeError(`${name}: the state must have ${model.states} value(s)`);
    }
    return model.scope(x, model.operatingInput);
  };
  return {
    relativeOrders: orders,
    coordinates: coordinates.map((e) => renderExpr(e)),
    decouplingMatrix: text(d.decoupling),
    alpha: alpha.map((e) => renderExpr(e)),
    beta: text(d.beta),
    linearSystem: n > 0 ? new StateSpaceModel(A, B, C, D) : new StateSpaceModel([], [], [], D),
    residualOrder: model.states - n,
    toLinear: (x) => evaluateAll(coordinates, scope(x)),
    control: (x, v) => {
      if (v.length !== p) throw new RangeError(`${name}: v must have ${p} value(s)`);
      const s = scope(x);
      const a = evaluateAll(alpha, s);
      return d.beta.map((r, i) => evaluateAll(r, s).reduce((q, b, j) => q + b * v[j], a[i]));
    },
  };
}

/** Split the closed-loop poles over the outputs: one list per output, or one flat list. */
function polesPerOutput(
  poles: readonly ControlComplexInput[] | readonly (readonly ControlComplexInput[])[],
  orders: readonly number[],
  name: string
): number[][] {
  if (!Array.isArray(poles)) throw new TypeError(`${name}: the poles must be an array`);
  const nested =
    orders.length > 0 &&
    poles.length === orders.length &&
    poles.every((p, i) => Array.isArray(p) && p.length === orders[i]);
  const total = orders.reduce((s, r) => s + r, 0);
  let lists: ControlComplexInput[][];
  if (nested) lists = (poles as ControlComplexInput[][]).map((p) => [...p]);
  else {
    if (poles.length !== total) {
      throw new RangeError(`${name}: expected ${total} pole(s), got ${poles.length}`);
    }
    let at = 0;
    lists = orders.map((r) => (poles as ControlComplexInput[]).slice(at, (at += r)));
  }
  return lists.map((list) => {
    const pts = list.map((p) => toComplexPoint(p, name));
    if (pts.some((z) => !(z.re < 0))) {
      throw new RangeError(`${name}: the poles must have negative real parts`);
    }
    const im = pts.reduce((s, z) => s + z.im, 0);
    if (Math.abs(im) > 1e-9) {
      throw new RangeError(`${name}: the poles of each output must come in conjugate pairs`);
    }
    return polyFromRootsReal(pts);
  });
}

/**
 * Control law that makes the outputs follow references (Mathematica
 * `AsymptoticOutputTracker`).
 *
 * The tracking error of output `i` decays with the given poles, one per order of the vector
 * relative order: `u = beta(x) (r^(rho) - sum c_k (y^(k) - r^(k)) - L_a^rho c)`. The internal
 * dynamics (`residualOrder` states) must be stable.
 *
 * @param sys - Continuous square model that is affine in its inputs, or a linear model
 * @param references - One expression in `t` per output
 * @param poles - Poles of the error dynamics: a flat list in output order, or one list per
 *   output
 * @returns Control law and closed loop
 *
 * @example
 * asymptoticOutputTracker(
 *   affineStateSpaceModel({ a: ['-x^3'], b: [['1']], c: ['x'] }, ['x']), ['sin(t)'], [-2]
 * ).control; // u = x^3 + cos(t) - 2 (x - sin(t))
 */
export function asymptoticOutputTracker(
  sys: ControlModelInput,
  references: readonly string[],
  poles: readonly ControlComplexInput[] | readonly (readonly ControlComplexInput[])[]
): OutputTracker {
  const name = 'asymptoticOutputTracker';
  const d = decouple(sys, name);
  const { sys: model } = d;
  if (!Array.isArray(references) || references.some((r) => typeof r !== 'string')) {
    throw new TypeError(`${name}: the references must be expression strings in t`);
  }
  if (references.length !== model.outputs) {
    throw new RangeError(
      `${name}: expected ${model.outputs} reference(s), got ${references.length}`
    );
  }
  if (model.stateNames.includes('t') || model.inputNames.includes('t')) {
    throw new RangeError(`${name}: 't' is reserved for the time`);
  }
  const orders = d.data.map((r) => r.order);
  const coefs = polesPerOutput(poles, orders, name);
  const v = references.map((text0, i) => {
    let ref = parseExpr(text0);
    const terms: Expr[] = [];
    for (let k = 0; k <= orders[i]; k++) {
      // coefs[i] holds 1, c_(rho-1), ..., c_0.
      const c = literal(coefs[i][orders[i] - k]);
      const error = k === orders[i] ? ref : minus(ref, d.data[i].lie[k]);
      terms.push(productExpr([c, error]));
      ref = partial(ref, 't');
    }
    return minus(sum(terms), d.drift[i]);
  });
  const control = applyMatrix(d.beta, v);
  const env = new Map(model.inputNames.map((u, i) => [u, control[i]]));
  const close = (es: readonly Expr[]): Expr[] => es.map((e) => substituteExpr(e, env));
  const closedLoop = new NonlinearStateSpaceModel(
    close(model.fExpr),
    close(model.gExpr),
    model.stateNames,
    [],
    { ...model.options, u0: [] },
    name
  );
  return {
    relativeOrders: orders,
    control: control.map((e) => renderExpr(e)),
    closedLoop,
    residualOrder: model.states - orders.reduce((s, r) => s + r, 0),
    evaluate: (x, t) => {
      if (x.length !== model.states) {
        throw new RangeError(`${name}: the state must have ${model.states} value(s)`);
      }
      return evaluateAll(control, { ...model.scope(x, model.operatingInput), t });
    },
  };
}

/** Potential of a closed one-form with value 0 at the operating point, by successive integration. */
function potential(
  form: readonly Expr[],
  x: readonly string[],
  x0: ReadonlyMap<string, Expr>,
  at: Record<string, number>
): Expr | undefined {
  let phi: Expr = ZERO;
  try {
    for (let j = 0; j < x.length; j++) {
      const rest = tidy(minus(form[j], partial(phi, x[j])));
      if (vanishes(rest)) continue;
      phi = sum([phi, parseExpr(integrate(renderExpr(rest), x[j]))]);
    }
    phi = tidy(minus(phi, substituteExpr(phi, x0)));
    // Special functions that have no numeric evaluation here go to the quadrature.
    if (!Number.isFinite(evalExprReal(phi, at))) return undefined;
    return form.every((w, j) => vanishes(minus(partial(phi, x[j]), w))) ? phi : undefined;
  } catch {
    // No closed form: the integrator throws, or leaves an integral() that has no derivative.
    return undefined;
  }
}

/** Nodes and weights of the 16-point Gauss-Legendre rule on [0, 1], by Newton iteration. */
function gaussNodes(): { s: number; w: number }[] {
  const n = 16;
  return Array.from({ length: n }, (_, i) => {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let dp = 0;
    for (let k = 0; k < 100; k++) {
      let [p0, p1] = [1, x];
      for (let j = 2; j <= n; j++) [p0, p1] = [p1, ((2 * j - 1) * x * p1 - (j - 1) * p0) / j];
      dp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp;
      x -= dx;
      if (Math.abs(dx) < 1e-16) break;
    }
    return { s: (1 + x) / 2, w: 1 / ((1 - x * x) * dp * dp) };
  });
}

/**
 * Exact linearization by a change of states alone (Mathematica
 * `StateTransformationLinearize`).
 *
 * A continuous model `x' = a(x) + b(x) u` with `a(x0) = 0` is linear in suitable coordinates
 * when the fields `ad_a^k b_j` commute and span the state space at `x0`. The coordinates come
 * from the frame of these fields: symbolically where the integrals have a closed form, else
 * by quadrature.
 *
 * @param sys - Continuous model that is affine in its inputs; `x0` is its operating point
 * @returns Coordinates and linear system
 * @throws RangeError when no such coordinates exist
 *
 * @example
 * stateTransformationLinearize(affineStateSpaceModel(
 *   { a: ['x2 - 2*x2*x1 + 2*x2^3', '-x1 + x2^2'], b: [['2*x2'], ['1']], c: ['x2'] }, ['x1', 'x2']
 * )).coordinates;
 */
export function stateTransformationLinearize(
  sys: ControlModelInput
): StateTransformationLinearization {
  const name = 'stateTransformationLinearize';
  const model = toAffineModel(sys, name);
  if (model.dt > 0) throw new RangeError(`${name}: discrete-time models are not supported`);
  const n = model.states;
  if (n === 0 || model.inputs === 0) {
    throw new RangeError(`${name}: the system must have states and inputs`);
  }
  const x = model.stateNames;
  const at = model.scope(model.initialState, model.operatingInput);
  const rest = evaluateAll(model.aExpr, at);
  if (rest.some((v) => Math.abs(v) > 1e-9)) {
    throw new RangeError(`${name}: the operating point must be an equilibrium of a(x)`);
  }
  // Fields ad_a^k b_j for k = 0 .. n, level by level.
  let level = model.inputNames.map((_, j) => model.bExpr.map((r) => r[j]));
  const fields: Expr[][] = [];
  const frame: Expr[][] = [];
  const values: number[][] = [];
  for (let k = 0; k <= n; k++) {
    for (const f of level) {
      fields.push(f);
      const v = evaluateAll(f, at);
      if (frame.length < n && matrixRankTol([...values, v], 1e-10) > values.length) {
        frame.push(f);
        values.push(v);
      }
    }
    level = level.map((f) => lieBracket(model.aExpr, f, x));
  }
  if (frame.length < n) {
    throw new RangeError(`${name}: the linearization at the operating point is not controllable`);
  }
  for (let i = 0; i < fields.length; i++) {
    for (let j = i + 1; j < fields.length; j++) {
      if (lieBracket(fields[i], fields[j], x).some((e) => !vanishes(e))) {
        throw new RangeError(`${name}: the model is not linear in any coordinates`);
      }
    }
  }
  const J = inverseMatrix(x.map((_, i) => frame.map((f) => f[i])));
  if (J === undefined) throw new RangeError(`${name}: the coordinate frame is singular`);
  const J0 = J.map((r) => evaluateAll(r, at));
  const J0i = invertMatrix(J0, name);
  const num = (M: readonly (readonly Expr[])[]): number[][] => M.map((r) => evaluateAll(r, at));
  const A = mulMat(mulMat(J0, num(jacobianOf(model.aExpr, x))), J0i);
  const B = num(multiplyMatrix(J, model.bExpr));
  const C = mulMat(num(jacobianOf(model.cExpr, x)), J0i);
  const D = num(model.dExpr);
  const origin = new Map(x.map((v, i) => [v, literal(model.initialState[i])]));
  const closed = J.map((r) => potential(r, x, origin, at));
  const found = closed.every((e): e is Expr => e !== undefined);
  const nodes = found ? [] : gaussNodes();
  const toLinear = (state: readonly number[]): number[] => {
    if (state.length !== n) throw new RangeError(`${name}: the state must have ${n} value(s)`);
    if (found) return evaluateAll(closed, model.scope(state, model.operatingInput));
    const step = state.map((v, i) => v - model.initialState[i]);
    const out = new Array<number>(n).fill(0);
    for (const { s, w } of nodes) {
      const scope = model.scope(
        model.initialState.map((v, i) => v + s * step[i]),
        model.operatingInput
      );
      J.forEach((r, i) => {
        out[i] += w * evaluateAll(r, scope).reduce((q, e, j) => q + e * step[j], 0);
      });
    }
    return out;
  };
  // Outputs are linear when dC/dx = C J everywhere and the feedthrough is constant.
  const offset = evaluateAll(model.cExpr, at).every((v) => Math.abs(v) < 1e-12);
  const outputLinear =
    offset &&
    jacobianOf(model.cExpr, x).every((r, i) =>
      r.every((e, j) =>
        vanishes(minus(e, sum(J.map((q, k) => productExpr([literal(C[i][k]), q[j]])))))
      )
    ) &&
    model.dExpr.every((r) => r.every((e) => x.every((v) => vanishes(partial(e, v)))));
  return {
    ...(found ? { coordinates: closed.map((e) => renderExpr(e)) } : {}),
    linearSystem: new StateSpaceModel(A, B, C, D, {
      inputName: [...model.inputNames],
    }),
    outputLinear,
    toLinear,
  };
}

/** Exponent vectors of `n` variables with total degree `1 .. order`, by degree. */
function monomialExponents(n: number, order: number): number[][] {
  const out: number[][] = [];
  const fill = (left: number, at: number, cur: number[]): void => {
    if (at === n - 1) {
      out.push([...cur, left]);
      return;
    }
    for (let k = left; k >= 0; k--) fill(left - k, at + 1, [...cur, k]);
  };
  for (let d = 1; d <= order; d++) fill(d, 0, []);
  return out;
}

/** Taylor coefficients of an expression up to a total degree, keyed by exponent vector. */
function taylorTable(
  e: Expr,
  x: readonly string[],
  scope: Record<string, number>,
  order: number,
  name: string
): Map<string, number> {
  const table = new Map<string, number>();
  const visit = (d: Expr, from: number, exps: number[], scale: number): void => {
    const v = evalExprReal(d, scope) * scale;
    if (!Number.isFinite(v)) {
      throw new RangeError(`${name}: the model has no Taylor expansion at the operating point`);
    }
    if (v !== 0) table.set(exps.join(), v);
    if (exps.reduce((s, k) => s + k, 0) === order) return;
    // Differentiate in a fixed variable order, so that each monomial is reached once.
    for (let j = from; j < x.length; j++) {
      const next = partial(d, x[j]);
      if (vanishes(next)) continue;
      const k = exps[j] + 1;
      visit(
        next,
        j,
        exps.map((q, i) => (i === j ? k : q)),
        scale / k
      );
    }
  };
  visit(e, 0, new Array<number>(x.length).fill(0), 1);
  return table;
}

/**
 * Carleman linearization (Mathematica `CarlemanLinearize`).
 *
 * The monomials of the state deviations up to `order` become the new states; higher monomials
 * are dropped. The result is linear without inputs and bilinear with them, and the first `n`
 * new states approximate the old states.
 *
 * @param sys - Continuous model that is affine in its inputs, at an equilibrium
 * @param order - Largest total degree of the monomials
 * @returns Monomials, matrices and the bilinear model
 *
 * @example
 * carlemanLinearize(affineStateSpaceModel({ a: ['-x + x^2'], b: [['1']], c: ['x'] }, ['x']), 2).A;
 * // => [[-1, 1], [0, -2]]
 */
export function carlemanLinearize(sys: ControlModelInput, order: number): CarlemanLinearization {
  const name = 'carlemanLinearize';
  const model = toAffineModel(sys, name);
  if (model.dt > 0) throw new RangeError(`${name}: discrete-time models are not supported`);
  if (!Number.isInteger(order) || order < 1) {
    throw new RangeError(`${name}: the order must be a positive integer, got ${String(order)}`);
  }
  const n = model.states;
  const m = model.inputs;
  if (n === 0) throw new RangeError(`${name}: the system must have states`);
  const x = model.stateNames;
  const at = model.scope(model.initialState, model.operatingInput);
  const taylor = (e: Expr): Map<string, number> => taylorTable(e, x, at, order, name);
  const u0 = model.operatingInput;
  const drift = model.aExpr.map((e, i) =>
    taylor(sum([e, ...model.bExpr[i].map((b, j) => productExpr([literal(u0[j]), b]))]))
  );
  const base = new Array<number>(n).fill(0).join();
  if (drift.some((t) => Math.abs(t.get(base) ?? 0) > 1e-9)) {
    throw new RangeError(`${name}: the operating point must be an equilibrium`);
  }
  const gains = model.bExpr.map((r) => r.map(taylor));
  const exponents = monomialExponents(n, order);
  const size = exponents.length;
  const index = new Map(exponents.map((e, i) => [e.join(), i]));
  const A = zerosMat(size, size);
  const N = Array.from({ length: m }, () => zerosMat(size, size));
  const B = zerosMat(size, m);
  // d/dt x^alpha = sum_i alpha_i x^(alpha - e_i) x_i'.
  const couple = (
    row: number,
    alpha: number[],
    i: number,
    table: Map<string, number>,
    M: number[][],
    constant: (v: number) => void
  ): void => {
    for (const [key, c] of table) {
      const beta = key.split(',').map(Number);
      const target = alpha.map((a, k) => a + beta[k] - (k === i ? 1 : 0));
      const degree = target.reduce((s, k) => s + k, 0);
      if (degree > order) continue;
      if (degree === 0) constant(alpha[i] * c);
      else M[row][index.get(target.join()) ?? 0] += alpha[i] * c;
    }
  };
  exponents.forEach((alpha, row) => {
    for (let i = 0; i < n; i++) {
      if (alpha[i] === 0) continue;
      couple(row, alpha, i, drift[i], A, () => undefined);
      gains[i].forEach((t, j) =>
        couple(row, alpha, i, t, N[j], (v) => {
          B[row][j] += v;
        })
      );
    }
  });
  const z = exponents.map((_, i) => `z${i + 1}`);
  const zs = z.map((v) => symExpr(v));
  const linear = (r: readonly number[]): Expr =>
    sum(r.map((v, k) => productExpr([literal(v), zs[k]])));
  const expand = (t: Map<string, number>): { row: number[]; constant: number } => {
    const row = new Array<number>(size).fill(0);
    let constant = 0;
    for (const [key, v] of t) {
      if (key === base) constant = v;
      else row[index.get(key) ?? 0] = v;
    }
    return { row, constant };
  };
  const c = model.cExpr.map((e, i) =>
    expand(taylor(sum([e, ...model.dExpr[i].map((q, j) => productExpr([literal(u0[j]), q]))])))
  );
  const d = model.dExpr.map((r) => r.map((e) => expand(taylor(e))));
  const bilinear = new AffineStateSpaceModel(
    {
      a: A.map(linear),
      b: B.map((r, i) => r.map((v, j) => sum([literal(v), linear(N[j][i])]))),
      c: c.map((e) => sum([literal(e.constant), linear(e.row)])),
      d: d.map((r) => r.map((e) => sum([literal(e.constant), linear(e.row)]))),
    },
    z,
    model.inputNames.map((v) => (z.includes(v) ? `${v}_in` : v)),
    {},
    name
  );
  return {
    exponents,
    monomials: exponents.map((e) => monomialText(e, x, model.initialState)),
    model: bilinear,
    A,
    N,
    B,
    C: c.map((e) => e.row),
    D: d.map((r) => r.map((e) => e.constant)),
  };
}

function monomialText(e: readonly number[], x: readonly string[], x0: readonly number[]): string {
  return e
    .map((k, i) => {
      if (k === 0) return '';
      const base = x0[i] === 0 ? x[i] : `(${x[i]} ${x0[i] < 0 ? '+' : '-'} ${Math.abs(x0[i])})`;
      return k === 1 ? base : `${base}^${k}`;
    })
    .filter((s) => s !== '')
    .join(' * ');
}
