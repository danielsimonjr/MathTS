/**
 * Mathematica-compatible ODE option constructors and normalizers
 * ({@link StepMonitor} and {@link WorkingPrecision}).
 *
 * @packageDocumentation
 */

import type {
  ODEOptions,
  StepMonitorCallback,
  StepMonitorEntry,
  StepMonitorRecorder,
  StepMonitorSpec,
  WorkingPrecisionSpec,
  WorkingPrecisionValue,
} from './types.js';

function isStepMonitorSpec(value: unknown): value is StepMonitorSpec {
  if (typeof value !== 'object' || value === null) return false;
  const kind = Reflect.get(value, 'kind');
  const cb = Reflect.get(value, 'callback');
  return kind === 'StepMonitor' && typeof cb === 'function';
}

function isWorkingPrecisionSpec(value: unknown): value is WorkingPrecisionSpec {
  if (typeof value !== 'object' || value === null) return false;
  return Reflect.get(value, 'kind') === 'WorkingPrecision' && 'precision' in value;
}

/**
 * Create a recording {@link StepMonitorRecorder} that captures every accepted step.
 *
 * @returns A {@link StepMonitorRecorder} whose `steps` array collects `{ t, y, step }` entries
 */
function createStepMonitorCollector(): StepMonitorRecorder {
  const steps: StepMonitorEntry[] = [];
  const callback: StepMonitorCallback = (t, y, step) => {
    steps.push({ t, y: Array.isArray(y) ? y.slice() : y, step });
  };
  return {
    kind: 'StepMonitor',
    callback,
    steps,
    clear() {
      steps.length = 0;
    },
  };
}

/** Callable interface for {@link StepMonitor} with `.collect()` helper. */
export interface StepMonitorFactory {
  (): StepMonitorRecorder;
  (callback: StepMonitorCallback): StepMonitorSpec;
  /** Create a step recorder that captures `{ t, y, step }` on every accepted step. */
  collect: () => StepMonitorRecorder;
}

function stepMonitorImpl(): StepMonitorRecorder;
function stepMonitorImpl(callback: StepMonitorCallback): StepMonitorSpec;
function stepMonitorImpl(callback?: StepMonitorCallback): StepMonitorSpec | StepMonitorRecorder {
  if (callback === undefined) {
    return createStepMonitorCollector();
  }
  if (typeof callback !== 'function') {
    throw new TypeError('StepMonitor: callback must be a function');
  }
  return { kind: 'StepMonitor', callback };
}

/**
 * Create a validated Mathematica-style `StepMonitor` option descriptor for `solveODE`.
 *
 * - Called with a callback `StepMonitor((t, y, step) => ...)`, returns a {@link StepMonitorSpec}
 *   that can be passed to `solveODE(..., { StepMonitor: ... })` or `{ stepMonitor: ... }`.
 * - Called with no arguments (`StepMonitor()` or `StepMonitor.collect()`), returns a
 *   {@link StepMonitorRecorder} that records every accepted step `{ t, y, step }` into `.steps`.
 */
export const StepMonitor: StepMonitorFactory = Object.assign(stepMonitorImpl, {
  collect: createStepMonitorCollector,
});

/**
 * Resolve and validate the `stepMonitor` / `StepMonitor` option on `ODEOptions`.
 *
 * @param options - ODE options object
 * @returns The validated step callback, or `undefined` when omitted
 */
export function _resolveStepMonitor(options: ODEOptions): StepMonitorCallback | undefined {
  const raw = options.stepMonitor ?? options.StepMonitor;
  if (raw === undefined) return undefined;
  if (typeof raw === 'function') {
    return raw;
  }
  if (isStepMonitorSpec(raw)) {
    return raw.callback;
  }
  throw new TypeError(
    'solveODE: "stepMonitor" / "StepMonitor" must be a function or StepMonitor(...) descriptor'
  );
}

/**
 * Validate a {@link WorkingPrecisionValue} (`'MachinePrecision'` or positive integer digits).
 *
 * @param value - Precision specification
 * @param caller - Caller name for error messages
 * @returns The validated precision value
 */
function validatePrecisionValue(value: unknown, caller: string): WorkingPrecisionValue {
  if (value === 'MachinePrecision') return 'MachinePrecision';
  if (typeof value !== 'number') {
    throw new TypeError(`${caller}: precision must be a positive integer or 'MachinePrecision'`);
  }
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1) {
    throw new RangeError(
      `${caller}: precision must be a finite integer >= 1 (got ${String(value)})`
    );
  }
  if (value > 1000) {
    throw new RangeError(`${caller}: precision must be <= 1000 (got ${value})`);
  }
  return value;
}

/** Callable interface for {@link WorkingPrecision} with `.MACHINE` constant. */
export interface WorkingPrecisionFactory {
  (precision?: WorkingPrecisionValue): WorkingPrecisionSpec;
  /** Symbolic constant representing IEEE-754 double precision (~15.95 decimal digits). */
  readonly MACHINE: 'MachinePrecision';
}

function workingPrecisionImpl(
  precision: WorkingPrecisionValue = 'MachinePrecision'
): WorkingPrecisionSpec {
  const validated = validatePrecisionValue(precision, 'WorkingPrecision');
  return { kind: 'WorkingPrecision', precision: validated };
}

/**
 * Create a validated Mathematica-style `WorkingPrecision` option descriptor for `solveODE`.
 *
 * Passing a positive integer `digits` (for example `WorkingPrecision(40)`) configures `solveODE`
 * (`RK23` / `RK45`) to execute on the arbitrary-precision `BigNumber` path at `digits` decimal
 * digits, restoring the global `BigNumber` precision when integration finishes. Passing
 * `'MachinePrecision'` (or `WorkingPrecision.MACHINE`) keeps the default IEEE-754 double path.
 */
export const WorkingPrecision: WorkingPrecisionFactory = Object.assign(workingPrecisionImpl, {
  MACHINE: 'MachinePrecision' as const,
});

/**
 * Resolve and validate the `workingPrecision` / `WorkingPrecision` option on `ODEOptions`.
 *
 * @param options - ODE options object
 * @returns The validated {@link WorkingPrecisionValue}, or `undefined` when omitted
 */
export function _resolveWorkingPrecision(options: ODEOptions): WorkingPrecisionValue | undefined {
  const raw: unknown = options.workingPrecision ?? options.WorkingPrecision;
  if (raw === undefined) return undefined;
  if (isWorkingPrecisionSpec(raw)) {
    return validatePrecisionValue(raw.precision, 'solveODE');
  }
  return validatePrecisionValue(raw, 'solveODE');
}
