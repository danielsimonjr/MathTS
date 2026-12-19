import { moduleProvider } from '../../module.js';
import {
  getWasm,
  isAsWasm,
  withAsF64,
  asReadReturnedF64,
  makeUnaryArrayDispatch,
  type RawWasm,
} from '../../bridges/common.js';
import {
  cosPiScalar,
  sinPiScalar,
  besselJUnderflows,
  besselYLogBound,
  besselIPlan,
  besselKGate,
} from '../scalars.js';
import { wasmPolicyAllows } from '../../policy.js';
import {
  MAX_BESSEL_J_SWEEP,
  MAX_RECURRENCE_ORDER,
  assertArrayWork,
} from '../../../shared/limits.js';
import { WASM_SPECIAL_THRESHOLD } from './threshold.js';
import {
  besselJ0JS,
  besselJ1JS,
  besselJnJS,
  besselY0JS,
  besselY1JS,
  besselYnJS,
} from './bessel-fallback.js';

// ---------------------------------------------------------------------------
// Public dispatch helpers
// ---------------------------------------------------------------------------

/**
 * Dispatch J0/J1/Y0/Y1 — and the order-fixed J_n/Y_n — over an array.
 * AS managed kernel → JS. All AS special kernels here bit-/tol-match the JS
 * reference to ≤1e-12 (verified Phase 3b), so they are repointed via the shared
 * `makeUnaryArrayDispatch` factory.
 */
export const besselJ0Dispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'bessel_j0_f64',
  js: besselJ0JS,
});
export const besselJ1Dispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'bessel_j1_f64',
  js: besselJ1JS,
});

/** The largest order that an AS kernel takes: its order is an i32. */
const AS_MAX_ORDER = 2147483647;

/**
 * Whether the AS `bessel_jn_f64` kernel gives the JS result for `order`. The kernel takes an
 * i32, so a non-integer or larger order would wrap or truncate. Its downward sweep has the
 * limit of the JS scalar and aborts above it, so an order whose sweep exceeds that limit stays
 * on the JS path, which throws the RangeError (or returns 0 for a small x) for each element.
 */
function besselJKernelTakes(order: number): boolean {
  if (!Number.isInteger(order)) return false;
  return besselJSweepStart(Math.abs(order)) <= MAX_BESSEL_J_SWEEP;
}

/** Whether the AS `bessel_yn_f64` kernel gives the JS result for `order` (an i32 integer). */
function besselYKernelTakes(order: number): boolean {
  return Number.isInteger(order) && Math.abs(order) <= AS_MAX_ORDER;
}

// ---------------------------------------------------------------------------
// Work bound of one array call (#1132)
// ---------------------------------------------------------------------------

/** The order above which `besselJScalar` and `besselYScalar` throw a RangeError by themselves. */
const SCALAR_ORDER_LIMIT = 2_500_000_000;

/** One downward-sweep step costs this many upward steps (the ratio of the two limits). */
const SWEEP_WEIGHT = MAX_RECURRENCE_ORDER / MAX_BESSEL_J_SWEEP;

/** The start order of the downward sweep of `besselJScalar` for the integer order `ni`. */
function besselJSweepStart(ni: number): number {
  return ni + 2 * Math.max(10, Math.ceil(Math.sqrt(40 * ni)));
}

/**
 * Recurrence steps that `besselJScalar(ni, x)` or `besselYScalar(ni, x)` runs for an integer
 * order `ni` in `[2, 2.5e9]`, in units of one upward step. A call that ends at once (a NaN or
 * infinite x, a zero result, a non-positive x for Y) and a call that throws by itself count 0.
 */
function besselElementSteps(kind: 'besselJ' | 'besselY', ni: number, x: number): number {
  if (!Number.isFinite(x)) return 0;
  const ax = Math.abs(x);
  if (kind === 'besselY') {
    if (x <= 0) return 0;
    // The overflow bound of besselYScalar returns -Infinity before any loop.
    if (besselYLogBound(ni, x) > 709.79) return 0;
    // Past k = 2x every step multiplies Y_k by more than 3, so the value overflows within
    // about 2000 more steps, and the scalar ends there.
    return Math.min(ni, 2 * Math.ceil(ax) + 2000);
  }
  // The zero bound and the power series of besselJScalar: no loop of the order.
  if (ax < 1e-15) return 0;
  if (besselJUnderflows(ni, ax)) return 0;
  if (ax > ni) return ni;
  const start = besselJSweepStart(ni);
  return start > MAX_BESSEL_J_SWEEP ? 0 : start * SWEEP_WEIGHT;
}

/**
 * Recurrence steps that `besselJScalar(nu, x)` or `besselYScalar(nu, x)` runs for a non-integer
 * order `nu` of absolute value at most 2.5e9, in units of one upward step. The zero and overflow
 * bounds, the O(1) Hankel shortcut and a non-positive or non-finite x count 0, as in the scalar.
 * Below x = 25 the Temme engine runs two loops of about `an - x + 1.5` steps. From x = 25 the
 * Hankel start runs one recurrence of `an` steps (J of an order at most x, or Y), and two for a
 * negative order and for J of an order above x (CF1 and the Y recurrence).
 */
function besselRealElementSteps(kind: 'besselJ' | 'besselY', nu: number, x: number): number {
  if (!(x > 0) || x === Infinity) return 0;
  const an = Math.abs(nu);
  const bound = besselYLogBound(an, x);
  if (kind === 'besselJ') {
    if (nu > 0) {
      if (besselJUnderflows(an, x)) return 0;
    } else if (Math.log(Math.abs(sinPiScalar(an))) + bound > 709.79) {
      return 0;
    }
  } else if (nu > 0) {
    if (bound > 709.79) return 0;
  } else {
    const c = cosPiScalar(an);
    if (c !== 0 && Math.log(Math.abs(c)) + bound > 709.79) return 0;
  }
  if (x > 1e5 && x > 4 * an * an) return 0;
  if (x < 25) return 2 * Math.max(0, an - x + 1.5);
  return nu < 0 || (kind === 'besselJ' && an > x) ? 2 * an : an;
}

/**
 * Throw a RangeError when one array call of `besselJ` or `besselY` needs more recurrence steps
 * than `MAX_RECURRENCE_ORDER`, the budget of one call (about 20 s). The scalar limits bound one
 * element, so an array of 1024 elements at order 2.4e9 ran for hours, and a non-integer order
 * (`besselJ(1e9 + 0.5, xs)`) ran one full recurrence per element. An integer order below 2
 * runs none. An element whose own call throws keeps its own message.
 *
 * @param kind - `'besselJ'` or `'besselY'`
 * @param n - Order
 * @param xs - Arguments
 * @throws RangeError if the total work is above the maximum
 */
export function assertBesselArrayWork(
  kind: 'besselJ' | 'besselY',
  n: number,
  xs: Float64Array
): void {
  // Olver's large-order expansion needs a fixed number of operations per element.
  if (Math.abs(n) >= 1000000) return;

  const ni = Math.abs(n);
  if (!Number.isInteger(n)) {
    // A NaN or infinite order gives NaN at once, and an order above the limit throws in the scalar.
    if (!Number.isFinite(n) || ni > SCALAR_ORDER_LIMIT) return;
    // One element runs at most 2 ni + 3 steps (besselRealElementSteps).
    if ((2 * ni + 3) * xs.length <= MAX_RECURRENCE_ORDER) return;
    let realSteps = 0;
    for (let i = 0; i < xs.length; i++) {
      realSteps += besselRealElementSteps(kind, n, xs[i]);
    }
    assertArrayWork(kind, n, xs.length, Math.ceil(realSteps), MAX_RECURRENCE_ORDER);
    return;
  }
  if (ni < 2 || ni > SCALAR_ORDER_LIMIT) return;
  // Most calls pass here: the largest possible total is within the budget.
  const perElement = kind === 'besselY' ? ni : Math.max(ni, besselJSweepStart(ni) * SWEEP_WEIGHT);
  if (perElement * xs.length <= MAX_RECURRENCE_ORDER) return;
  let steps = 0;
  for (let i = 0; i < xs.length; i++) {
    steps += besselElementSteps(kind, ni, xs[i]);
  }
  assertArrayWork(kind, n, xs.length, Math.ceil(steps), MAX_RECURRENCE_ORDER);
}

/**
 * Throw a RangeError when one array call of `besselI` needs more than `MAX_RECURRENCE_ORDER`
 * steps in total, as `assertBesselArrayWork` does for J and Y. One element runs the product and
 * the series (`besselIPlan`: nu + 2 m steps, 0 when a gate returns at once) and, for a negative
 * real order, the recurrence of K (at most an steps, and it ends within 2000 steps past 2 x).
 * An order above the limit and a NaN or infinite order are the scalar's.
 */
export function assertBesselIArrayWork(n: number, xs: Float64Array): void {
  const an = Math.abs(n);
  if (!Number.isFinite(n) || an > SCALAR_ORDER_LIMIT) return;
  // m <= x / 2, so one element runs at most an + |x| steps: most calls pass here.
  let xmax = 0;
  for (let i = 0; i < xs.length; i++) {
    const ax = Math.abs(xs[i]);
    if (ax > xmax && ax < Infinity) xmax = ax;
  }
  if ((an + xmax) * xs.length <= MAX_RECURRENCE_ORDER) return;
  const integer = Number.isInteger(n);
  let steps = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const ax = Math.abs(x);
    if (!(ax > 0) || ax === Infinity || (x < 0 && !integer)) continue;
    const plan = besselIPlan(an, ax);
    steps += plan[1];
    if (n < 0 && !integer) steps += Math.min(an, 2 * Math.ceil(ax) + 2000);
  }
  assertArrayWork('besselI', n, xs.length, Math.ceil(steps), MAX_RECURRENCE_ORDER);
}

/**
 * The array guard of besselK: the recurrence runs about |n| steps for each element that the gate
 * (`besselKGate`) does not decide, and the total is held to MAX_RECURRENCE_ORDER. An order
 * above the limit is left to the scalar (its gate or its RangeError).
 */
export function assertBesselKArrayWork(n: number, xs: Float64Array): void {
  const an = Math.abs(n);
  if (!Number.isFinite(n) || an > SCALAR_ORDER_LIMIT || an * xs.length <= MAX_RECURRENCE_ORDER) {
    return;
  }
  let steps = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (x > 0 && x < Infinity && besselKGate(an, x, 1) === 0) steps += an;
  }
  assertArrayWork('besselK', n, xs.length, Math.ceil(steps), MAX_RECURRENCE_ORDER);
}

/** Order-`n` (`n ≥ 2`) variant of an AS managed `<name>(order, xs)` kernel. */
function besselOrderDispatch(
  order: number,
  xs: Float64Array,
  asName: string,
  js: (n: number, xs: Float64Array) => Float64Array,
  kernelTakes: (order: number) => boolean
): Float64Array {
  const n = xs.length;
  if (n >= WASM_SPECIAL_THRESHOLD && kernelTakes(order) && wasmPolicyAllows(asName, n)) {
    const wasm = getWasm() as unknown as RawWasm | null;
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: <asName>(order, xs) -> Float64Array.
        const out = withAsF64(wasm, [xs], (mod, [h]) =>
          asReadReturnedF64(mod, (mod[asName] as (o: number, x: number) => number)(order, h))
        );
        if (out) return out;
      } catch {
        // fall through to JS
      }
    }
  }
  return js(order, xs);
}

/** Dispatch J_order over an array — AS managed, then JS. */
export function besselJDispatch(order: number, xs: Float64Array): Float64Array {
  if (order === 0) return besselJ0Dispatch(xs);
  if (order === 1) return besselJ1Dispatch(xs);
  return besselOrderDispatch(order, xs, 'bessel_jn_f64', besselJnJS, besselJKernelTakes);
}

export const besselY0Dispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'bessel_y0_f64',
  js: besselY0JS,
});
export const besselY1Dispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'bessel_y1_f64',
  js: besselY1JS,
});

/** Dispatch Y_order over an array — AS managed, then JS. */
export function besselYDispatch(order: number, xs: Float64Array): Float64Array {
  if (order === 0) return besselY0Dispatch(xs);
  if (order === 1) return besselY1Dispatch(xs);
  return besselOrderDispatch(order, xs, 'bessel_yn_f64', besselYnJS, besselYKernelTakes);
}

/**
 * Test-only hook — re-exported so tests can reset loader state
 * without importing WasmLoader directly.
 */
export function resetBesselWasm(): void {
  moduleProvider?.reset();
}
