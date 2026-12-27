/**
 * Nonlinear and input-affine state-space models with symbolic equations, and the queries and
 * transformations that accept linear and nonlinear models.
 *
 * @packageDocumentation
 */

import {
  type Expr,
  evalExprReal,
  exprContainsSymbol,
  exprVars,
  parseExpr,
  renderExpr,
  substituteExpr,
  symExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type LtiModelInput,
  StateSpaceModel,
  toLtiModel,
} from '../../../../functions/src/control/models.js';
import type {
  ControlMatrixInput,
  ControlVectorInput,
} from '../../../../functions/src/control/types.js';
import { DelayStateSpaceModel } from '../../../../functions/src/control/model-data/delays.js';
import {
  DescriptorStateSpaceModel,
  dss,
} from '../../../../functions/src/control/model-data/descriptor.js';
import { linearRelativeOrders } from '../../../../functions/src/control/system-algebra/block-operations.js';
import type { SimulatableSystem } from '../../../../functions/src/control/system-algebra/input-output-response.js';
import { linearStateTransform } from '../../../../functions/src/control/system-algebra/model-queries.js';
import {
  mulMat,
  toFiniteMatrix,
  toFiniteVector,
} from '../../../../functions/src/control/linalg-helpers.js';
import {
  ZERO,
  applyMatrix,
  evaluateAll,
  inverseMatrix,
  jacobianOf,
  lieDerivative,
  literal,
  multiplyMatrix,
  partial,
  productExpr,
  sum,
  tidy,
  vanishes,
} from './vector-fields.js';

/** Options of the nonlinear model constructors. */
export interface NonlinearModelOptions {
  /** Sample period (default 0: continuous time). */
  dt?: number;
  /** Numeric values of the symbols that are neither states, inputs nor the time `t`. */
  parameters?: Readonly<Record<string, number>>;
  /** Operating values of the states (default 0). */
  x0?: ControlVectorInput;
  /** Operating values of the inputs (default 0). */
  u0?: ControlVectorInput;
}

/** Equations of a nonlinear model: `x' = f(x, u)`, `y = g(x, u)`. */
export interface NonlinearEquations {
  /** Right-hand sides of the state equations. */
  f: readonly string[];
  /** Output equations. */
  g: readonly string[];
}

/** Equations of an input-affine model: `x' = a(x) + b(x) u`, `y = c(x) + d(x) u`. */
export interface AffineEquations {
  /** Drift vector field. */
  a: readonly string[];
  /** Input vector fields, one row per state and one column per input. */
  b: readonly (readonly string[])[];
  /** Output functions. */
  c: readonly string[];
  /** Feedthrough, one row per output (default 0). */
  d?: readonly (readonly string[])[];
}

/** Any system model accepted by the nonlinear functions. */
export type ControlModelInput = LtiModelInput | NonlinearStateSpaceModel;

function parseList(list: readonly string[], label: string, name: string): Expr[] {
  if (!Array.isArray(list))
    throw new TypeError(`${name}: ${label} must be an array of expressions`);
  return list.map((s) => {
    if (typeof s !== 'string') {
      throw new TypeError(`${name}: ${label} must hold expression strings, got ${typeof s}`);
    }
    return parseExpr(s);
  });
}

function checkNames(names: readonly string[], label: string, name: string): string[] {
  if (
    !Array.isArray(names) ||
    names.some((s) => typeof s !== 'string' || !/^[A-Za-z_]\w*$/.test(s))
  ) {
    throw new TypeError(`${name}: ${label} must be an array of variable names`);
  }
  if (new Set(names).size !== names.length)
    throw new RangeError(`${name}: ${label} must be distinct`);
  return [...names];
}

function pointOf(
  v: ControlVectorInput | undefined,
  size: number,
  label: string,
  name: string
): number[] {
  if (v === undefined) return new Array<number>(size).fill(0);
  const out = toFiniteVector(v, name);
  if (out.length !== size) throw new RangeError(`${name}: ${label} must have ${size} value(s)`);
  return out;
}

const defaultInputs = (m: number): string[] =>
  m === 1 ? ['u'] : Array.from({ length: m }, (_, i) => `u${i + 1}`);

/**
 * Nonlinear state-space model with symbolic equations; create it with
 * {@link nonlinearStateSpaceModel}.
 */
export class NonlinearStateSpaceModel implements SimulatableSystem {
  /** Sample period (0 for continuous time). */
  readonly dt: number;
  /** State variables. */
  readonly stateNames: readonly string[];
  /** Input variables. */
  readonly inputNames: readonly string[];
  /** Values of the parameters. */
  readonly parameters: Readonly<Record<string, number>>;
  /** Operating values of the states; also the default initial state of a simulation. */
  readonly initialState: readonly number[];
  /** Operating values of the inputs. */
  readonly operatingInput: readonly number[];
  /** Parsed state equations. */
  readonly fExpr: readonly Expr[];
  /** Parsed output equations. */
  readonly gExpr: readonly Expr[];

  /** Build a model from parsed equations; use {@link nonlinearStateSpaceModel}. */
  constructor(
    f: readonly Expr[],
    g: readonly Expr[],
    states: readonly string[],
    inputs: readonly string[],
    options: NonlinearModelOptions,
    name = 'nonlinearStateSpaceModel'
  ) {
    this.stateNames = checkNames(states, 'the states', name);
    this.inputNames = checkNames(inputs, 'the inputs', name);
    if (f.length !== states.length) {
      throw new RangeError(`${name}: ${f.length} state equations for ${states.length} states`);
    }
    if (g.length === 0) throw new RangeError(`${name}: at least one output is required`);
    const dt = options.dt ?? 0;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
      throw new RangeError(`${name}: dt must be finite and >= 0, got ${String(dt)}`);
    }
    this.dt = dt;
    this.parameters = { ...options.parameters };
    for (const [k, v] of Object.entries(this.parameters)) {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`${name}: parameter ${k} must be finite, got ${String(v)}`);
      }
    }
    const known = new Set([...states, ...inputs, ...Object.keys(this.parameters), 't', 'pi', 'e']);
    if (known.size < states.length + inputs.length + Object.keys(this.parameters).length) {
      throw new RangeError(`${name}: states, inputs and parameters must have distinct names`);
    }
    for (const e of [...f, ...g]) {
      const free = exprVars(e).find((v) => !known.has(v));
      if (free !== undefined) {
        throw new RangeError(`${name}: unknown symbol '${free}'; give its value in 'parameters'`);
      }
    }
    this.fExpr = f;
    this.gExpr = g;
    this.initialState = pointOf(options.x0, states.length, 'x0', name);
    this.operatingInput = pointOf(options.u0, inputs.length, 'u0', name);
  }

  /** State equations as strings. */
  get f(): string[] {
    return this.fExpr.map((e) => renderExpr(e));
  }
  /** Output equations as strings. */
  get g(): string[] {
    return this.gExpr.map((e) => renderExpr(e));
  }
  /** Number of states. */
  get states(): number {
    return this.stateNames.length;
  }
  /** Number of inputs. */
  get inputs(): number {
    return this.inputNames.length;
  }
  /** Number of outputs. */
  get outputs(): number {
    return this.gExpr.length;
  }

  /** Variable bindings for a state, an input and a time. */
  scope(x: readonly number[], u: readonly number[], t = 0): Record<string, number> {
    const s: Record<string, number> = { t, ...this.parameters };
    this.stateNames.forEach((v, i) => {
      s[v] = x[i];
    });
    this.inputNames.forEach((v, i) => {
      s[v] = u[i];
    });
    return s;
  }

  /** `f(x, u, t)`: state derivative, or the next state in discrete time. */
  dynamics(x: readonly number[], u: readonly number[], t = 0): number[] {
    return evaluateAll(this.fExpr, this.scope(x, u, t));
  }

  /** `g(x, u, t)`: output vector. */
  output(x: readonly number[], u: readonly number[], t = 0): number[] {
    return evaluateAll(this.gExpr, this.scope(x, u, t));
  }

  /**
   * Linear model for small deviations from a point.
   *
   * @param x - State (default: the operating point)
   * @param u - Input (default: the operating point)
   * @returns State-space model of the deviations
   */
  linearize(x?: ControlVectorInput, u?: ControlVectorInput): StateSpaceModel {
    const at = this.scope(
      x === undefined ? this.initialState : pointOf(x, this.states, 'x', 'linearize'),
      u === undefined ? this.operatingInput : pointOf(u, this.inputs, 'u', 'linearize')
    );
    const J = (fs: readonly Expr[], v: readonly string[]): number[][] =>
      jacobianOf(fs, v).map((r) => evaluateAll(r, at));
    const parts = [
      J(this.fExpr, this.stateNames),
      J(this.fExpr, this.inputNames),
      J(this.gExpr, this.stateNames),
      J(this.gExpr, this.inputNames),
    ];
    if (parts.some((M) => M.some((r) => r.some((v) => !Number.isFinite(v))))) {
      throw new RangeError('linearize: the model is not differentiable at the point');
    }
    return new StateSpaceModel(parts[0], parts[1], parts[2], parts[3], {
      dt: this.dt,
      stateName: [...this.stateNames],
      inputName: [...this.inputNames],
    });
  }

  /** Options that rebuild a model with the same time base, parameters and operating point. */
  get options(): NonlinearModelOptions {
    return {
      dt: this.dt,
      parameters: this.parameters,
      x0: [...this.initialState],
      u0: [...this.operatingInput],
    };
  }
}

/** Input-affine state-space model; create it with {@link affineStateSpaceModel}. */
export class AffineStateSpaceModel extends NonlinearStateSpaceModel {
  /** Parsed drift `a(x)`. */
  readonly aExpr: readonly Expr[];
  /** Parsed input fields `b(x)`. */
  readonly bExpr: readonly (readonly Expr[])[];
  /** Parsed output functions `c(x)`. */
  readonly cExpr: readonly Expr[];
  /** Parsed feedthrough `d(x)`. */
  readonly dExpr: readonly (readonly Expr[])[];

  /** Build a model from parsed equations; use {@link affineStateSpaceModel}. */
  constructor(
    parts: {
      a: readonly Expr[];
      b: readonly (readonly Expr[])[];
      c: readonly Expr[];
      d: readonly (readonly Expr[])[];
    },
    states: readonly string[],
    inputs: readonly string[],
    options: NonlinearModelOptions,
    name = 'affineStateSpaceModel'
  ) {
    const { a, b, c, d } = parts;
    const m = inputs.length;
    if (b.length !== a.length || b.some((r) => r.length !== m)) {
      throw new RangeError(`${name}: b must be ${a.length} x ${m}`);
    }
    if (d.length !== c.length || d.some((r) => r.length !== m)) {
      throw new RangeError(`${name}: d must be ${c.length} x ${m}`);
    }
    for (const e of [...a, ...b.flat(), ...c, ...d.flat()]) {
      const bad = inputs.find((u) => exprContainsSymbol(e, u));
      if (bad !== undefined) {
        throw new RangeError(`${name}: a, b, c and d must not depend on the input ${bad}`);
      }
    }
    const u = inputs.map((v) => symExpr(v));
    const join = (base: readonly Expr[], M: readonly (readonly Expr[])[]): Expr[] =>
      base.map((e, i) => sum([e, ...M[i].map((q, j) => productExpr([q, u[j]]))]));
    super(join(a, b), join(c, d), states, inputs, options, name);
    this.aExpr = a;
    this.bExpr = b;
    this.cExpr = c;
    this.dExpr = d;
  }

  /** Drift `a(x)` as strings. */
  get a(): string[] {
    return this.aExpr.map((e) => renderExpr(e));
  }
  /** Input fields `b(x)` as strings. */
  get b(): string[][] {
    return this.bExpr.map((r) => r.map((e) => renderExpr(e)));
  }
  /** Output functions `c(x)` as strings. */
  get c(): string[] {
    return this.cExpr.map((e) => renderExpr(e));
  }
  /** Feedthrough `d(x)` as strings. */
  get d(): string[][] {
    return this.dExpr.map((r) => r.map((e) => renderExpr(e)));
  }
}

/** Default state names `x1, x2, ...` of a converted linear model. */
const stateSymbols = (n: number): string[] => Array.from({ length: n }, (_, i) => `x${i + 1}`);

function linearToAffine(sys: LtiModelInput, name: string): AffineStateSpaceModel {
  const model = toLtiModel(sys, 'any', name);
  if (!model.isProper) throw new RangeError(`${name}: the system must be proper`);
  const g = model.toSs();
  if ([...g.inputDelay, ...g.outputDelay, ...(g.ioDelay ?? []).flat()].some((d) => d !== 0)) {
    throw new RangeError(`${name}: models with delays are not supported`);
  }
  const x = stateSymbols(g.states);
  const xs = x.map((v) => symExpr(v));
  const row = (r: readonly number[]): Expr =>
    sum(r.map((v, j) => productExpr([literal(v), xs[j]])));
  return new AffineStateSpaceModel(
    {
      a: g.A.map(row),
      b: g.B.map((r) => r.map(literal)),
      c: g.states > 0 ? g.C.map(row) : g.D.map(() => ZERO),
      d: g.D.map((r) => r.map(literal)),
    },
    x,
    defaultInputs(g.inputs),
    { dt: g.dt },
    name
  );
}

/** Split `f(x, u)` into `a(x) + b(x) u`; `undefined` when it is not affine in `u`. */
function splitAffine(
  fs: readonly Expr[],
  inputs: readonly string[]
): { base: Expr[]; gain: Expr[][] } | undefined {
  const zero = new Map(inputs.map((v) => [v, ZERO]));
  const gain = jacobianOf(fs, inputs);
  for (const r of gain) {
    for (const e of r) {
      if (inputs.some((v) => exprContainsSymbol(e, v) && !vanishes(partial(e, v))))
        return undefined;
    }
  }
  return {
    base: fs.map((e) => tidy(substituteExpr(e, zero))),
    gain: gain.map((r) => r.map((e) => tidy(substituteExpr(e, zero)))),
  };
}

/** Coerce a model to input-affine form; throws when the equations are not affine in the inputs. */
export function toAffineModel(sys: ControlModelInput, name: string): AffineStateSpaceModel {
  if (sys instanceof AffineStateSpaceModel) return sys;
  if (!(sys instanceof NonlinearStateSpaceModel)) return linearToAffine(sys, name);
  const f = splitAffine(sys.fExpr, sys.inputNames);
  const g = splitAffine(sys.gExpr, sys.inputNames);
  if (f === undefined || g === undefined) {
    throw new RangeError(`${name}: the equations are not affine in the inputs`);
  }
  return new AffineStateSpaceModel(
    { a: f.base, b: f.gain, c: g.base, d: g.gain },
    sys.stateNames,
    sys.inputNames,
    sys.options,
    name
  );
}

/**
 * Nonlinear state-space model `x' = f(x, u)`, `y = g(x, u)` (Mathematica
 * `NonlinearStateSpaceModel`).
 *
 * The equations are expression strings; `t` is the time. One argument converts a linear or
 * affine model. The model can be evaluated, linearized, and simulated with
 * `inputOutputResponse`.
 *
 * @param equations - `{ f, g }`, or a model to convert
 * @param states - State variables
 * @param inputs - Input variables
 * @param options - `{ dt, parameters, x0, u0 }`
 * @returns Model
 *
 * @example
 * const pendulum = nonlinearStateSpaceModel(
 *   { f: ['w', '-9.81 * sin(q) + u'], g: ['q'] }, ['q', 'w'], ['u']
 * );
 * pendulum.linearize().A; // => [[0, 1], [-9.81, 0]]
 */
export function nonlinearStateSpaceModel(
  equations: NonlinearEquations | ControlModelInput,
  states?: readonly string[],
  inputs: readonly string[] = [],
  options: NonlinearModelOptions = {}
): NonlinearStateSpaceModel {
  const name = 'nonlinearStateSpaceModel';
  if (states === undefined) {
    const sys = equations as ControlModelInput;
    const m = sys instanceof NonlinearStateSpaceModel ? sys : linearToAffine(sys, name);
    return new NonlinearStateSpaceModel(m.fExpr, m.gExpr, m.stateNames, m.inputNames, m.options);
  }
  if (
    typeof equations !== 'object' ||
    equations === null ||
    !('f' in equations) ||
    !('g' in equations)
  ) {
    throw new TypeError(`${name}: the equations must be { f, g }`);
  }
  const { f, g } = equations as NonlinearEquations;
  return new NonlinearStateSpaceModel(
    parseList(f, 'f', name),
    parseList(g, 'g', name),
    states,
    inputs,
    options
  );
}

/**
 * Input-affine state-space model `x' = a(x) + b(x) u`, `y = c(x) + d(x) u` (Mathematica
 * `AffineStateSpaceModel`).
 *
 * One argument converts a linear model, or a nonlinear model whose equations are affine in
 * the inputs.
 *
 * @param equations - `{ a, b, c, d }`, or a model to convert
 * @param states - State variables
 * @param options - `{ inputs, dt, parameters, x0, u0 }`; the default input names are `u`, or
 *   `u1, u2, ...`
 * @returns Model
 *
 * @example
 * affineStateSpaceModel({ a: ['x2', '-sin(x1)'], b: [['0'], ['1']], c: ['x1'] }, ['x1', 'x2']);
 */
export function affineStateSpaceModel(
  equations: AffineEquations | ControlModelInput,
  states?: readonly string[],
  options: NonlinearModelOptions & { inputs?: readonly string[] } = {}
): AffineStateSpaceModel {
  const name = 'affineStateSpaceModel';
  if (states === undefined) return toAffineModel(equations as ControlModelInput, name);
  const e = equations as AffineEquations;
  if (
    typeof e !== 'object' ||
    e === null ||
    !Array.isArray(e.a) ||
    !Array.isArray(e.b) ||
    !Array.isArray(e.c)
  ) {
    throw new TypeError(`${name}: the equations must be { a, b, c, d }`);
  }
  const b = e.b.map((r) => parseList(r, 'b', name));
  const c = parseList(e.c, 'c', name);
  const m = b[0]?.length ?? options.inputs?.length ?? 0;
  const { inputs, ...rest } = options;
  return new AffineStateSpaceModel(
    {
      a: parseList(e.a, 'a', name),
      b,
      c,
      d: e.d ? e.d.map((r) => parseList(r, 'd', name)) : c.map(() => new Array<Expr>(m).fill(ZERO)),
    },
    states,
    inputs ?? defaultInputs(m),
    rest
  );
}

/** Classes of {@link systemsModelLinearity}. */
export type ModelLinearity = 'linear' | 'inputAffine' | 'nonlinear';

/**
 * Linearity of a system model (Mathematica `SystemsModelLinearity`).
 *
 * `'linear'`: linear in states and inputs together, without constant terms;
 * `'inputAffine'`: `a(x) + b(x) u`; else `'nonlinear'`. Delay and descriptor models are
 * linear.
 *
 * @param sys - System model
 * @returns Class of the model
 *
 * @example
 * systemsModelLinearity(nonlinearStateSpaceModel({ f: ['x^2 + u'], g: ['x'] }, ['x'], ['u']));
 * // => 'inputAffine'
 */
export function systemsModelLinearity(
  sys: ControlModelInput | DelayStateSpaceModel | DescriptorStateSpaceModel
): ModelLinearity {
  if (sys instanceof DelayStateSpaceModel || sys instanceof DescriptorStateSpaceModel)
    return 'linear';
  if (!(sys instanceof NonlinearStateSpaceModel)) {
    toLtiModel(sys, 'any', 'systemsModelLinearity');
    return 'linear';
  }
  const all = [...sys.stateNames, ...sys.inputNames];
  const zero = new Map(all.map((v) => [v, ZERO]));
  const eqs = [...sys.fExpr, ...sys.gExpr];
  const constantJacobian = jacobianOf(eqs, all).every((r) =>
    r.every((e) => !exprContainsSymbol(e, 't') && all.every((v) => vanishes(partial(e, v))))
  );
  const homogeneous = eqs.every((e) => {
    const v = evalExprReal(substituteExpr(e, zero), { t: 0, ...sys.parameters });
    return v === 0 && !exprContainsSymbol(substituteExpr(e, zero), 't');
  });
  if (constantJacobian && homogeneous) return 'linear';
  const affine = splitAffine(eqs, sys.inputNames) !== undefined;
  return affine ? 'inputAffine' : 'nonlinear';
}

/** Relative order of each output with the Lie derivatives below it. */
export interface RelativeOrderData {
  /** Relative order (`Infinity` when no input reaches the output). */
  order: number;
  /** `L_a^k c` for `k = 0 .. order`. */
  lie: Expr[];
  /** Coefficients of the inputs in the derivative of the relative order. */
  gains: Expr[];
}

/** Relative orders and Lie derivatives of a continuous input-affine model. */
export function relativeOrderData(sys: AffineStateSpaceModel, name: string): RelativeOrderData[] {
  if (sys.dt > 0) {
    throw new RangeError(`${name}: discrete-time nonlinear models are not supported`);
  }
  const x = sys.stateNames;
  return sys.cExpr.map((c, i) => {
    if (sys.dExpr[i].some((e) => !vanishes(e)))
      return { order: 0, lie: [c], gains: [...sys.dExpr[i]] };
    const lie = [c];
    for (let r = 1; r <= sys.states; r++) {
      const h = lie[r - 1];
      const gains = sys.inputNames.map((_, j) =>
        lieDerivative(
          h,
          sys.bExpr.map((row) => row[j]),
          x
        )
      );
      lie.push(lieDerivative(h, sys.aExpr, x));
      if (gains.some((e) => !vanishes(e))) return { order: r, lie, gains };
    }
    return { order: Number.POSITIVE_INFINITY, lie, gains: sys.inputNames.map(() => ZERO) };
  });
}

/**
 * Vector relative orders (Mathematica `SystemsModelVectorRelativeOrders`).
 *
 * For each output, the number of time derivatives (or steps, for discrete linear models)
 * until an input appears: 0 with direct feedthrough, `Infinity` when no input reaches the
 * output.
 *
 * @param sys - Linear model, or continuous model that is affine in its inputs
 * @returns One relative order per output
 *
 * @example
 * systemsModelVectorRelativeOrders(tf([1], [1, 3, 2])); // => [2]
 */
export function systemsModelVectorRelativeOrders(sys: ControlModelInput): number[] {
  const name = 'systemsModelVectorRelativeOrders';
  if (!(sys instanceof NonlinearStateSpaceModel)) return linearRelativeOrders(sys);
  return relativeOrderData(toAffineModel(sys, name), name).map((r) => r.order);
}

/** Nonlinear change of state variables `x = p(z)`. */
export interface NonlinearTransformation {
  /** Old states as expressions of the new ones. */
  x: readonly string[];
  /** New state variables. */
  z: readonly string[];
  /** New states as expressions of the old ones; needed for discrete-time models. */
  inverse?: readonly string[];
}

/**
 * Change of state variables (Mathematica `StateSpaceTransform`).
 *
 * - Matrix `P`: `x = P z` gives `(P^-1 A P, P^-1 B, C P, D)`.
 * - `{ P, Q }`: premultiplies the state equations by `Q` and gives the descriptor model
 *   `(Q A P, Q B, C P, D)` with `E = Q P`.
 * - `{ x, z }`: the nonlinear change `x = p(z)`; the result is a nonlinear model, affine when
 *   the input model is.
 *
 * @param sys - Linear or nonlinear model
 * @param transform - Transformation
 * @returns Transformed model
 *
 * @example
 * stateSpaceTransform(ss([[0, 1], [-2, -3]], [[0], [1]], [[1, 0]], [[0]]), [[1, 1], [-1, -2]]);
 * // => A = diag(-1, -2)
 */
export function stateSpaceTransform(
  sys: ControlModelInput,
  transform:
    ControlMatrixInput | { P: ControlMatrixInput; Q: ControlMatrixInput } | NonlinearTransformation
): StateSpaceModel | DescriptorStateSpaceModel | NonlinearStateSpaceModel {
  const name = 'stateSpaceTransform';
  if (typeof transform !== 'object' || transform === null) {
    throw new TypeError(`${name}: expected a matrix, { P, Q } or { x, z }`);
  }
  if ('P' in transform && 'Q' in transform) {
    if (sys instanceof NonlinearStateSpaceModel) {
      throw new RangeError(`${name}: { P, Q } applies to linear models`);
    }
    const g = toLtiModel(sys, 'any', name).toSs();
    const P = toFiniteMatrix(transform.P, name);
    const Q = toFiniteMatrix(transform.Q, name);
    if ([P, Q].some((M) => M.length !== g.states || M[0].length !== g.states)) {
      throw new RangeError(`${name}: P and Q must be ${g.states} x ${g.states}`);
    }
    return dss(mulMat(mulMat(Q, g.A), P), mulMat(Q, g.B), mulMat(g.C, P), g.D, mulMat(Q, P), g.dt);
  }
  if (!('z' in transform) || !('x' in transform)) {
    const P = transform as ControlMatrixInput;
    if (!(sys instanceof NonlinearStateSpaceModel)) return linearStateTransform(sys, P, name);
    const M = toFiniteMatrix(P, name);
    if (M.length !== sys.states || M[0].length !== sys.states) {
      throw new RangeError(`${name}: the transformation must be ${sys.states} x ${sys.states}`);
    }
    const z = freshNames(sys);
    const zs = z.map((v) => symExpr(v));
    return changeVariables(
      sys,
      M.map((r) => sum(r.map((v, j) => productExpr([literal(v), zs[j]])))),
      z,
      undefined,
      name
    );
  }
  const model = sys instanceof NonlinearStateSpaceModel ? sys : linearToAffine(sys, name);
  const z = checkNames(transform.z, 'the new states', name);
  const x = parseList(transform.x, 'x', name);
  if (z.length !== model.states || x.length !== model.states) {
    throw new RangeError(`${name}: the change of variables must have ${model.states} equations`);
  }
  const inverse = transform.inverse && parseList(transform.inverse, 'inverse', name);
  return changeVariables(model, x, z, inverse, name);
}

/** New state names `z1, z2, ...` that clash with no symbol of the model. */
export function freshNames(sys: NonlinearStateSpaceModel): string[] {
  const used = new Set([...sys.stateNames, ...sys.inputNames, ...Object.keys(sys.parameters)]);
  let base = 'z';
  while (sys.stateNames.some((_, i) => used.has(`${base}${i + 1}`))) base += '_';
  return sys.stateNames.map((_, i) => `${base}${i + 1}`);
}

function changeVariables(
  sys: NonlinearStateSpaceModel,
  p: readonly Expr[],
  z: readonly string[],
  inverse: readonly Expr[] | undefined,
  name: string
): NonlinearStateSpaceModel {
  const env = new Map(sys.stateNames.map((v, i) => [v, p[i]]));
  const pull = (e: Expr): Expr => tidy(substituteExpr(e, env));
  const Jp = jacobianOf(p, z);
  const constant = Jp.every((r) => r.every((e) => z.every((v) => !exprContainsSymbol(e, v))));
  if (sys.dt > 0 && !constant && inverse === undefined) {
    throw new RangeError(`${name}: a nonlinear change of a discrete-time model needs 'inverse'`);
  }
  if (inverse !== undefined) {
    const back = inverse.map((e) => substituteExpr(e, env));
    if (
      inverse.length !== z.length ||
      back.some((e, i) => !vanishes(sum([e, productExpr([literal(-1), symExpr(z[i])])])))
    ) {
      throw new RangeError(`${name}: 'inverse' does not invert the change of variables`);
    }
  }
  const Ji = inverseMatrix(Jp);
  if (Ji === undefined) throw new RangeError(`${name}: the change of variables is not invertible`);
  const x0 = operatingPoint(sys, p, z, inverse, name);
  const options: NonlinearModelOptions = { ...sys.options, x0 };
  if (sys.dt > 0 && !constant && inverse !== undefined) {
    // z+ = q(f(p(z), u)).
    const next = new Map(sys.stateNames.map((v, i) => [v, pull(sys.fExpr[i])]));
    return new NonlinearStateSpaceModel(
      inverse.map((e) => tidy(substituteExpr(e, next))),
      sys.gExpr.map(pull),
      z,
      sys.inputNames,
      options,
      name
    );
  }
  if (sys instanceof AffineStateSpaceModel) {
    return new AffineStateSpaceModel(
      {
        a: applyMatrix(Ji, sys.aExpr.map(pull)),
        b: multiplyMatrix(
          Ji,
          sys.bExpr.map((r) => r.map(pull))
        ),
        c: sys.cExpr.map(pull),
        d: sys.dExpr.map((r) => r.map(pull)),
      },
      z,
      sys.inputNames,
      options,
      name
    );
  }
  return new NonlinearStateSpaceModel(
    applyMatrix(Ji, sys.fExpr.map(pull)),
    sys.gExpr.map(pull),
    z,
    sys.inputNames,
    options,
    name
  );
}

/** Operating point in the new variables: from the inverse map, or by Newton iteration on `p(z) = x0`. */
function operatingPoint(
  sys: NonlinearStateSpaceModel,
  p: readonly Expr[],
  z: readonly string[],
  inverse: readonly Expr[] | undefined,
  name: string
): number[] {
  if (inverse !== undefined) {
    const v = evaluateAll(inverse, sys.scope(sys.initialState, sys.operatingInput));
    if (v.every(Number.isFinite)) return v;
    throw new RangeError(`${name}: the inverse is undefined at the operating point`);
  }
  const Ji = inverseMatrix(jacobianOf(p, z));
  const scopeOf = (v: readonly number[]): Record<string, number> => ({
    ...sys.parameters,
    ...Object.fromEntries(z.map((k, i) => [k, v[i]])),
  });
  for (const start of [0, 0.5, 1, -0.5]) {
    let v = z.map(() => start);
    for (let k = 0; k < 60 && Ji !== undefined; k++) {
      const s = scopeOf(v);
      const r = evaluateAll(p, s).map((e, i) => e - sys.initialState[i]);
      const d = Ji.map((row) => evaluateAll(row, s).reduce((q, e, j) => q + e * r[j], 0));
      if (!d.every(Number.isFinite)) break;
      v = v.map((e, i) => e - d[i]);
      if (Math.max(0, ...d.map(Math.abs)) <= 1e-14 * Math.max(1, ...v.map(Math.abs))) return v;
    }
  }
  throw new RangeError(
    `${name}: no operating point in the new variables was found; give 'inverse'`
  );
}
