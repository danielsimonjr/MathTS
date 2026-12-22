/**
 * Shared strip/re-attach Unit adapters for numerical routines.
 * @packageDocumentation
 */

import {
  Unit,
  isBigNumber,
  isComplex,
  isFraction,
  isMatrix,
  isUnit,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { isNativeMatrix } from '../index.js';
import { collectionSize } from './collection-shape.js';
import { denseOfSize, type BridgeDenseMatrix } from './dense-bridge.js';
import {
  numberVector,
  vectorCoordinates,
  vectorMatrixEntries,
  type ScientificVector,
  type VectorMatrix,
} from './number-matrix.js';

/** Scalar or Unit input accepted by unit-aware numerical routines. */
export type NumericOrUnit = number | UnitInstance;

/** Vector input that may hold plain numbers or Unit quantities. */
export type NumericOrUnitVector =
  ScientificVector | readonly UnitInstance[] | readonly NumericOrUnit[];

/** Type-narrowing wrapper around `isUnit`. */
export function isUnitValue(x: unknown): x is UnitInstance {
  return isUnit(x);
}

/** Clone a Unit as a valueless unit template preserving units and prefix. */
export function valuelessUnit(u: UnitInstance): UnitInstance {
  const copy = u.clone();
  copy.value = null;
  copy.clearExactSI();
  return copy;
}

/** Convert a Unit's value to a plain JS number in `target`, checking valuation and dimension. */
export function unitToNumber(
  fn: string,
  u: UnitInstance,
  target: UnitInstance,
  role: string
): number {
  if (u.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
  if (!u.equalBase(target)) {
    throw new DimensionError(
      `${fn}: incompatible units for ${role} (${u.formatUnits()} vs ${target.formatUnits()})`
    );
  }
  const raw = u.toNumeric(target);
  if (typeof raw === 'number') return raw;
  if (isComplex(raw)) throw new TypeError(`${fn}: complex Unit not supported for ${role}`);
  if (isBigNumber(raw) || isFraction(raw)) return Number(raw.valueOf());
  if (typeof raw === 'bigint') return Number(raw);
  throw new TypeError(`${fn}: unsupported Unit value for ${role}`);
}

/** Convert a Unit to a finite JS number in `target`. */
export function unitToFiniteNumber(
  fn: string,
  u: UnitInstance,
  target: UnitInstance,
  role: string
): number {
  const n = unitToNumber(fn, u, target, role);
  if (!Number.isFinite(n)) throw new RangeError(`${fn}: ${role} must be finite`);
  return n;
}

/** Coerce a scalar Unit operation result (e.g. `divide` / `multiply`) to a JS number or Unit. */
function coerceUnitProductOrQuotient(raw: unknown): NumericOrUnit {
  if (isUnitValue(raw)) {
    if (raw.hasBase('NONE')) {
      return typeof raw.value === 'number' ? raw.value : Number(raw.value);
    }
    return raw;
  }
  if (typeof raw === 'number') return raw;
  if (isBigNumber(raw) || isFraction(raw)) return Number(raw.valueOf());
  if (typeof raw === 'bigint') return Number(raw);
  throw new TypeError('numeric-unit-adapters: unsupported derived unit result');
}

/** Re-attach `template` to a numeric result; dimensionless or non-finite values stay numbers. */
export function wrapUnit(value: number, template: UnitInstance | null): NumericOrUnit {
  if (template === null || !Number.isFinite(value)) return value;
  const wrapped = new Unit(value, template);
  return wrapped.hasBase('NONE')
    ? typeof wrapped.value === 'number'
      ? wrapped.value
      : Number(wrapped.value)
    : wrapped;
}

/** Re-attach per-coordinate unit templates to a numeric solution vector. */
export function wrapUnitVector(
  values: readonly number[],
  units: readonly (UnitInstance | null)[]
): NumericOrUnit[] {
  return values.map((v, i) => wrapUnit(v, units[i] ?? null));
}

/** Pack a Unit-or-number vector back into a boxed matrix matching `input`'s shape. */
export function packUnitVectorResult(
  input: VectorMatrix,
  samples: NumericOrUnit[]
): BridgeDenseMatrix {
  const shape = collectionSize(input);
  if (shape.length === 1) return denseOfSize(samples, [samples.length]);
  const row = shape[0] === 1;
  const dims: [number, number] = row ? [1, samples.length] : [samples.length, 1];
  const data = row ? [samples] : samples.map((x) => [x]);
  return denseOfSize(data, dims);
}

/** Re-attach `yUnit * xUnit` to an integral result; dimensionless products simplify to numbers. */
export function attachIntegralUnit(
  value: number,
  yUnit: UnitInstance | null,
  xUnit: UnitInstance | null
): NumericOrUnit {
  if ((yUnit === null && xUnit === null) || !Number.isFinite(value)) return value;
  if (yUnit !== null && xUnit === null) return wrapUnit(value, yUnit);
  if (yUnit === null && xUnit !== null) return wrapUnit(value, xUnit);
  return coerceUnitProductOrQuotient(new Unit(value, yUnit!).multiply(new Unit(1, xUnit!)));
}

/** Re-attach `yUnit / xUnit` to a derivative result; dimensionless ratios simplify to numbers. */
export function attachDerivativeUnit(
  value: number,
  yUnit: UnitInstance | null,
  xUnit: UnitInstance | null
): NumericOrUnit {
  if ((yUnit === null && xUnit === null) || !Number.isFinite(value)) return value;
  if (yUnit !== null && xUnit === null) return wrapUnit(value, yUnit);
  if (yUnit === null && xUnit !== null) {
    return coerceUnitProductOrQuotient(new Unit(value).divide(new Unit(1, xUnit)));
  }
  return coerceUnitProductOrQuotient(new Unit(value, yUnit!).divide(new Unit(1, xUnit!)));
}

/**
 * Compute the target unit scale `numUnit^numPower / denUnit^denPower` as a `UnitInstance`
 * when dimensional, or a plain numeric scale factor when dimensionless (e.g. `cm / m = 0.01`).
 */
export function derivedUnitScale(
  numUnit: UnitInstance | null,
  denUnit: UnitInstance | null,
  denPower = 1,
  numPower = 1
): NumericOrUnit {
  let num: NumericOrUnit = 1;
  if (numUnit !== null) {
    const base = new Unit(1, numUnit);
    num = numPower === 1 ? base : coerceUnitProductOrQuotient(base.pow(numPower));
  }
  let den: NumericOrUnit = 1;
  if (denUnit !== null) {
    const base = new Unit(1, denUnit);
    den = denPower === 1 ? base : coerceUnitProductOrQuotient(base.pow(denPower));
  }
  if (isUnitValue(num) && isUnitValue(den)) {
    return coerceUnitProductOrQuotient(num.divide(den));
  }
  if (isUnitValue(num)) return num;
  if (isUnitValue(den)) return coerceUnitProductOrQuotient(new Unit(1).divide(den));
  return num / den;
}

/**
 * Convert a scalar or Unit value to the numeric magnitude expressed in `scale`
 * (produced by {@link derivedUnitScale} or a valueless `UnitInstance`), checking
 * dimension compatibility and optional finiteness.
 */
export function convertToUnitScale(
  fn: string,
  raw: unknown,
  scale: NumericOrUnit,
  role: string,
  requireFinite = true
): number {
  let num: number;
  if (isUnitValue(scale)) {
    if (!isUnitValue(raw)) {
      throw new TypeError(`${fn}: ${role} must be a Unit compatible with ${scale.formatUnits()}`);
    }
    const target = valuelessUnit(scale);
    const scaleNum = scale.value == null ? 1 : unitToNumber(fn, scale, target, role);
    num = unitToNumber(fn, raw, target, role) / scaleNum;
  } else {
    if (isUnitValue(raw)) {
      if (raw.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
      if (!raw.hasBase('NONE')) {
        throw new DimensionError(
          `${fn}: ${role} has unit (${raw.formatUnits()}) where a dimensionless value was expected`
        );
      }
      const v = typeof raw.value === 'number' ? raw.value : Number(raw.value);
      num = v / scale;
    } else if (typeof raw === 'number') {
      num = raw / scale;
    } else {
      throw new TypeError(`${fn}: ${role} must be a number`);
    }
  }
  if (requireFinite && !Number.isFinite(num)) {
    throw new RangeError(`${fn}: ${role} must be finite`);
  }
  return num;
}

/** Normalize a scalar number or valued finite Unit into `{ value, unit }`. */
export function normalizeScalarUnit(
  fn: string,
  input: unknown,
  role: string
): { value: number; unit: UnitInstance | null } {
  if (isUnitValue(input)) {
    if (input.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
    const unit = valuelessUnit(input);
    return { value: unitToFiniteNumber(fn, input, unit, role), unit };
  }
  if (typeof input === 'number') {
    return { value: input, unit: null };
  }
  throw new TypeError(`${fn}: ${role} must be a number or Unit`);
}

function readRawVectorEntries(fn: string, input: unknown): readonly unknown[] | null {
  if (Array.isArray(input)) return input;
  if (isNativeMatrix(input) || isMatrix(input)) {
    return vectorMatrixEntries(fn, input as VectorMatrix);
  }
  return null;
}

/** Extract a homogeneous numeric or Unit vector, converting Units to the first entry's unit. */
export function extractNumericOrUnitVector(
  fn: string,
  input: unknown,
  role: string
): { values: number[]; unit: UnitInstance | null } {
  const entries = readRawVectorEntries(fn, input);
  if (entries === null) {
    return { values: vectorCoordinates(fn, input as ScientificVector), unit: null };
  }
  if (!entries.some(isUnitValue)) {
    return {
      values: numberVector(fn, entries),
      unit: null,
    };
  }
  const first = entries[0];
  if (!isUnitValue(first)) {
    throw new TypeError(`${fn}: ${role} cannot mix Unit and non-Unit values`);
  }
  if (first.value == null) throw new TypeError(`${fn}: ${role} contains a valueless unit`);
  const base = valuelessUnit(first);
  const values = entries.map((e, i) => {
    if (!isUnitValue(e)) {
      throw new TypeError(`${fn}: ${role} cannot mix Unit and non-Unit values (at index ${i})`);
    }
    return unitToNumber(fn, e, base, `${role}[${i}]`);
  });
  return { values, unit: base };
}

/** Extract a parameter vector where each entry may independently be a number or Unit. */
export function extractHeterogeneousUnitVector(
  fn: string,
  input: unknown,
  role: string
): { values: number[]; units: (UnitInstance | null)[]; hasUnits: boolean } {
  const entries = readRawVectorEntries(fn, input);
  if (entries === null) {
    const plain = vectorCoordinates(fn, input as ScientificVector);
    return { values: plain, units: plain.map(() => null), hasUnits: false };
  }
  if (!entries.some(isUnitValue)) {
    const plain = numberVector(fn, entries);
    return { values: plain, units: plain.map(() => null), hasUnits: false };
  }
  const values = new Array<number>(entries.length);
  const units = new Array<UnitInstance | null>(entries.length);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (isUnitValue(e)) {
      if (e.value == null) throw new TypeError(`${fn}: ${role} contains a valueless unit`);
      const u = valuelessUnit(e);
      units[i] = u;
      values[i] = unitToFiniteNumber(fn, e, u, `${role}[${i}]`);
    } else if (typeof e === 'number') {
      units[i] = null;
      values[i] = e;
    } else {
      throw new TypeError(`${fn}: ${role}[${i}] must be a number or Unit`);
    }
  }
  return { values, units, hasUnits: true };
}

/** Convert a scalar query point against the coordinate vector's unit. */
export function convertQueryPoint(
  fn: string,
  x: unknown,
  xUnit: UnitInstance | null,
  role: string
): number {
  if (xUnit !== null) {
    if (!isUnitValue(x)) {
      throw new TypeError(`${fn}: ${role} must be a Unit compatible with ${xUnit.formatUnits()}`);
    }
    return unitToNumber(fn, x, xUnit, role);
  }
  if (isUnitValue(x)) {
    throw new TypeError(`${fn}: ${role} is a Unit but coordinates are plain numbers`);
  }
  if (typeof x !== 'number') throw new TypeError(`${fn}: ${role} must be a number`);
  return x;
}

/** Normalize scalar or Unit interval bounds `[a, b]` to numeric coordinates in `a`'s unit. */
export function normalizeLimits(
  fn: string,
  a: unknown,
  b: unknown
): { aNum: number; bNum: number; xUnit: UnitInstance | null } {
  const aU = isUnitValue(a);
  const bU = isUnitValue(b);
  if (aU !== bU) throw new TypeError(`${fn}: limits cannot mix Unit and non-Unit values`);
  if (aU && bU) {
    if (a.value == null) throw new TypeError(`${fn}: lower limit cannot be a valueless unit`);
    const xUnit = valuelessUnit(a);
    return {
      aNum: unitToFiniteNumber(fn, a, xUnit, 'lower limit'),
      bNum: unitToFiniteNumber(fn, b, xUnit, 'upper limit'),
      xUnit,
    };
  }
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError(`${fn}: limits must be numbers or Units`);
  }
  return { aNum: a, bNum: b, xUnit: null };
}

/** Read and validate a scalar callback output, lazily establishing `yUnit` on first call. */
function readCallbackOutput(
  fn: string,
  raw: unknown,
  role: string,
  currentUnit: UnitInstance | null | undefined
): { value: number; unit: UnitInstance | null } {
  if (currentUnit === undefined) {
    if (isUnitValue(raw)) {
      if (raw.value == null) throw new TypeError(`${fn}: ${role} returned a valueless unit`);
      const yUnit = valuelessUnit(raw);
      return { value: unitToNumber(fn, raw, yUnit, role), unit: yUnit };
    }
    if (typeof raw === 'number') {
      return { value: raw, unit: null };
    }
    throw new TypeError(`${fn}: ${role} must return a number or Unit`);
  }
  if (currentUnit !== null) {
    if (!isUnitValue(raw)) {
      throw new TypeError(`${fn}: ${role} returned a non-Unit where a Unit was expected`);
    }
    return { value: unitToNumber(fn, raw, currentUnit, role), unit: currentUnit };
  }
  if (isUnitValue(raw) || typeof raw !== 'number') {
    throw new TypeError(`${fn}: ${role} must return a number`);
  }
  return { value: raw, unit: null };
}

/** Wrap a callback `f(x)` to pass/strip Units lazily and enforce consistent dimensions. */
export function createUnitCallbackAdapter(
  fn: string,
  f: (x: never) => unknown,
  xUnit: UnitInstance | null,
  role: string
): { call: (xNum: number) => number; getYUnit: () => UnitInstance | null | undefined } {
  let yUnit: UnitInstance | null | undefined = undefined;
  return {
    call: (xNum: number): number => {
      const raw = f((xUnit !== null ? new Unit(xNum, xUnit) : xNum) as never);
      const out = readCallbackOutput(fn, raw, role, yUnit);
      yUnit = out.unit;
      return out.value;
    },
    getYUnit: () => yUnit,
  };
}

/**
 * Wrap a multivariate scalar callback `f(x)` to pass per-coordinate Units and lazily
 * strip the scalar return value while enforcing a consistent output dimension.
 */
export function createUnitVectorCallbackAdapter(
  fn: string,
  f: (x: never) => unknown,
  xUnits: readonly (UnitInstance | null)[],
  role: string
): { call: (xNum: number[]) => number; getYUnit: () => UnitInstance | null | undefined } {
  const hasUnits = xUnits.some((u) => u !== null);
  let yUnit: UnitInstance | null | undefined = undefined;
  return {
    call: (xNum: number[]): number => {
      const arg: NumericOrUnit[] = hasUnits
        ? xNum.map((v, i) => (xUnits[i] !== null ? new Unit(v, xUnits[i]!) : v))
        : xNum;
      const raw = f(arg as never);
      const out = readCallbackOutput(fn, raw, role, yUnit);
      yUnit = out.unit;
      return out.value;
    },
    getYUnit: () => yUnit,
  };
}

/**
 * Wrap a nonlinear residual map `F` for `fsolve`: supports scalar or vector inputs with
 * per-coordinate Units and per-component residual Units.
 */
export function createUnitResidualAdapter(
  fn: string,
  F: (x: never) => unknown,
  xUnits: readonly (UnitInstance | null)[],
  isScalarInput: boolean,
  n: number
): { call: (xNum: number[]) => number[]; getResUnits: () => (UnitInstance | null)[] | undefined } {
  const hasUnits = xUnits.some((u) => u !== null);
  let resUnits: (UnitInstance | null)[] | undefined = undefined;
  return {
    call: (xNum: number[]): number[] => {
      const raw = isScalarInput
        ? F((xUnits[0] !== null ? new Unit(xNum[0], xUnits[0]) : xNum[0]) as never)
        : F(
            (hasUnits
              ? xNum.map((v, i) => (xUnits[i] !== null ? new Unit(v, xUnits[i]!) : v))
              : xNum) as never
          );
      let items: readonly unknown[];
      if (typeof raw === 'number' || isUnitValue(raw)) {
        if (n !== 1) {
          throw new TypeError(`${fn}: F(x0) must be a number[] of length ${n}`);
        }
        items = [raw];
      } else if (Array.isArray(raw) && raw.length === n) {
        items = raw;
      } else {
        throw new TypeError(`${fn}: F(x0) must be a number[] of length ${n}`);
      }
      const out = new Array<number>(n);
      if (resUnits === undefined) {
        const discovered = new Array<UnitInstance | null>(n);
        for (let i = 0; i < n; i++) {
          const r = readCallbackOutput(fn, items[i], `F(x)[${i}]`, undefined);
          discovered[i] = r.unit;
          out[i] = r.value;
        }
        resUnits = discovered;
      } else {
        for (let i = 0; i < n; i++) {
          out[i] = readCallbackOutput(fn, items[i], `F(x)[${i}]`, resUnits[i]).value;
        }
      }
      return out;
    },
    getResUnits: () => resUnits,
  };
}

/** Convert one box-bound endpoint against its coordinate's unit (preserving `±Infinity`). */
function normalizeBoundEndpoint(
  fn: string,
  bound: unknown,
  coordUnit: UnitInstance | null,
  role: string
): number {
  if (coordUnit !== null) {
    if (typeof bound === 'number' && !Number.isFinite(bound) && !Number.isNaN(bound)) {
      return bound;
    }
    if (!isUnitValue(bound)) {
      throw new TypeError(
        `${fn}: ${role} must be a Unit compatible with ${coordUnit.formatUnits()}`
      );
    }
    return unitToNumber(fn, bound, coordUnit, role);
  }
  if (isUnitValue(bound)) {
    throw new TypeError(`${fn}: ${role} is a Unit but coordinate is a plain number`);
  }
  if (typeof bound !== 'number') {
    throw new TypeError(`${fn}: ${role} must be a number`);
  }
  return bound;
}

/**
 * Normalize per-coordinate box bounds `[lo, hi][]` against coordinate units `xUnits`.
 * Accepts nested arrays or matrices of numbers or Units (`±Infinity` allowed for open bounds).
 */
export function normalizeUnitBounds(
  fn: string,
  boundsInput: unknown,
  xUnits: readonly (UnitInstance | null)[]
): [number, number][] {
  let rows: readonly unknown[];
  if (Array.isArray(boundsInput)) {
    rows = boundsInput;
  } else if (isNativeMatrix(boundsInput) || isMatrix(boundsInput)) {
    rows = (boundsInput as { toArray(): unknown[] }).toArray();
  } else {
    throw new TypeError(`${fn}: bounds must be an array or matrix of [lo, hi] pairs`);
  }
  return rows.map((row, i) => {
    if (!Array.isArray(row) || row.length !== 2) {
      throw new RangeError('bounds must contain two endpoints per coordinate');
    }
    const coordUnit = xUnits[i] ?? null;
    return [
      normalizeBoundEndpoint(fn, row[0], coordUnit, `bounds[${i}][0]`),
      normalizeBoundEndpoint(fn, row[1], coordUnit, `bounds[${i}][1]`),
    ];
  });
}
