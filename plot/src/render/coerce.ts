import {
  isMatrix,
  isComplex,
  isBigNumber,
  isFraction,
  isUnit,
  isQuantityArray,
  prepareUnitAxis,
  number as toNumber,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import type { Data } from './types.js';

function isUnitInstance(v: unknown): v is UnitInstance {
  return isUnit(v) && typeof (v as Partial<UnitInstance>).toNumeric === 'function';
}

/** Coerce a single scalar of unknown provenance to a JS number (Complex → real part). */
function scalar(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  if (isUnitInstance(v)) {
    const n = v.toNumeric();
    return typeof n === 'number' ? n : Number(n);
  }
  if (isComplex(v)) return (v as { re: number }).re;
  if (isBigNumber(v) || isFraction(v)) {
    try {
      return toNumber(v as never) as number;
    } catch {
      return NaN;
    }
  }
  return Number(v as number);
}

/** Unwrap a core Matrix or QuantityArray (or leave arrays/typed-arrays as-is) to a JS array. */
function unwrap(raw: Data): unknown {
  if (isQuantityArray(raw)) {
    return raw.toNumeric();
  }
  if (isMatrix(raw)) {
    try {
      return (raw as { toArray(): unknown }).toArray();
    } catch {
      return raw;
    }
  }
  return raw;
}

/**
 * Resolve a series that may contain `Unit`s or a `QuantityArray` into numeric values
 * in a common display unit, returning `{ data, unit }`. Non-unit series pass through.
 */
export function resolveUnitSeries(
  raw: Data,
  targetUnit?: string
): { data: Data; unit: string | null } {
  if (isQuantityArray(raw)) {
    const prepared = prepareUnitAxis(raw, targetUnit);
    return { data: prepared.values, unit: prepared.unit };
  }
  if (Array.isArray(raw) && raw.some((entry) => isUnit(entry))) {
    const prepared = prepareUnitAxis(raw as readonly (number | UnitInstance)[], targetUnit);
    return { data: prepared.values, unit: prepared.unit };
  }
  return { data: raw, unit: targetUnit ?? null };
}

/** Flatten + coerce to finite numbers; non-finite entries are dropped. */
export function coerce1d(raw: Data): number[] {
  const u = unwrap(raw);
  const arr = Array.isArray(u) ? u.flat(Infinity) : u instanceof Float64Array ? Array.from(u) : [];
  const out: number[] = [];
  for (const v of arr) {
    const n = scalar(v);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

/** Like coerce1d but position-preserving: non-finite stays NaN (no dropping). */
export function coerce1dPositional(raw: Data): number[] {
  const u = unwrap(raw);
  const arr = Array.isArray(u) ? u.flat(Infinity) : u instanceof Float64Array ? Array.from(u) : [];
  return arr.map((v) => scalar(v));
}

/** Coerce a 2-D grid; each cell → number (non-finite kept as NaN gaps). */
export function coerce2d(raw: Data): number[][] {
  const u = unwrap(raw);
  if (!Array.isArray(u)) return [];
  return u.map((row) => {
    const r = row instanceof Float64Array ? Array.from(row) : Array.isArray(row) ? row : [row];
    return r.map((v) => {
      const n = scalar(v);
      return Number.isFinite(n) ? n : NaN;
    });
  });
}
