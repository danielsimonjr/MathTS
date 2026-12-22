/**
 * Polar plotting (`r(θ)`) in SVG and TikZ through the shared Scene pipeline.
 *
 * Accepts:
 * - Explicit data series: `polar(theta, r, opts?)`
 * - Function sampling: `polar(fn, opts?)` sampling `r = fn(theta)` over `[thetaMin, thetaMax]`
 * - Multiple series: `polar(seriesList, opts?)`
 *
 * Uses Mathcad polar-to-Cartesian conversion `(x, y) = pol2xy(r, theta) = (r cos θ, r sin θ)`
 * so negative radii reflect cleanly through the origin (`r < 0` at `θ` plots at `|r|` along `θ + π`).
 *
 * @packageDocumentation
 */

import {
  DimensionMismatchError,
  Unit,
  isBigNumber,
  isComplex,
  isFraction,
  isMatrix,
  isUnitValue,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { pol2xy } from '@danielsimonjr/mathts-functions';
import { emit } from '../render/emit.js';
import { niceTicks } from '../render/scale.js';
import { THEMES, fmt } from '../render/svg.js';
import type { Prim, Scene } from '../render/scene.js';
import type { PlotOptions } from '../render/types.js';

/** Accepted 1-D coordinate input for polar data series. */
export type PolarData =
  readonly number[] | Float64Array | readonly UnitInstance[] | { toArray(): unknown };

/** Callback form `r = fn(theta)` sampled over `[thetaMin, thetaMax]`. */
export type PolarFunction =
  ((theta: number) => number | UnitInstance) | ((theta: UnitInstance) => number | UnitInstance);

/** Descriptor for one series in a multi-series {@link polar} plot. */
export interface PolarSeries {
  /** Angle values in radians (or compatible angle `Unit`s). Required when `fn` is omitted. */
  theta?: PolarData;
  /** Radius values (or compatible `Unit`s). Required when `fn` is omitted. */
  r?: PolarData;
  /** Function `r = fn(theta)` sampled over `[thetaMin, thetaMax]`. */
  fn?: PolarFunction;
  /** Lower angle bound override when sampling `fn` (default: options `thetaMin` / `from` / `0`). */
  thetaMin?: number | UnitInstance;
  /** Upper angle bound override when sampling `fn` (default: options `thetaMax` / `to` / `2π`). */
  thetaMax?: number | UnitInstance;
  /** Sample count override when sampling `fn` (integer `>= 2`; default: options `samples` / `200`). */
  samples?: number;
  /** Legend label for this series. */
  label?: string;
  /** Explicit stroke color (CSS hex or TikZ color name). */
  color?: string;
  /** Stroke width in pixels (default `2`). */
  lineWidth?: number;
  /** Draw point markers on finite vertices (default: options `markers` / `false`). */
  markers?: boolean;
}

/** Options for {@link polar}. */
export interface PolarOptions extends PlotOptions {
  /** Lower angle bound for function sampling (radians or angle `Unit`; default `0`). */
  thetaMin?: number | UnitInstance;
  /** Upper angle bound for function sampling (radians or angle `Unit`; default `2π`). */
  thetaMax?: number | UnitInstance;
  /** Approximate number of concentric radial grid rings (integer `>= 1`; default `4`). */
  rings?: number;
  /** Number of radial spoke lines around `[0, 2π)` (integer `>= 2`; default `8`). */
  spokes?: number;
  /** Unit format for angular spoke labels: `'degrees'` (`0°`, `45°`, …) or `'radians'` (`0`, `π/4`, …). */
  angleUnits?: 'degrees' | 'radians';
  /** Explicit outer radial bound (`> 0`, finite). Auto-computed from `max(|r|)` when omitted. */
  rMax?: number;
  /** Optional radial label or unit annotation appended to the outer radial tick. */
  rLabel?: string;
  /** Draw point markers on vertices (default `false`). */
  markers?: boolean;
}

interface ResolvedSeries {
  /** Contiguous finite `(x, y)` runs in Cartesian polar coordinates. */
  runs: Array<Array<[number, number]>>;
  /** Maximum `|r|` encountered across all finite samples in this series. */
  maxAbsR: number;
  label?: string;
  color?: string;
  lineWidth: number;
  markers: boolean;
  rUnit?: string;
}

let cachedRadUnit: UnitInstance | null = null;
function radUnit(): UnitInstance {
  if (cachedRadUnit === null) cachedRadUnit = Unit.parse('rad');
  return cachedRadUnit;
}

function isUnitInst(x: unknown): x is UnitInstance {
  return isUnitValue(x);
}

function unitNumericValue(fn: string, u: UnitInstance, target: UnitInstance, role: string): number {
  if (u.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
  if (!u.equalBase(target)) {
    throw new DimensionMismatchError(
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

function angleToRadians(value: unknown, role: string): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new RangeError(`polar: ${role} must be finite`);
    return value;
  }
  if (isUnitInst(value)) {
    const n = unitNumericValue('polar', value, radUnit(), role);
    if (!Number.isFinite(n)) throw new RangeError(`polar: ${role} must be finite`);
    return n;
  }
  throw new TypeError(`polar: ${role} must be a number or angle Unit`);
}

function unwrapSequence(raw: unknown, role: string): readonly unknown[] | Float64Array {
  let u: unknown = raw;
  if (isMatrix(u) && typeof u === 'object' && u !== null && 'toArray' in u) {
    const toArr = u.toArray;
    if (typeof toArr === 'function') u = Reflect.apply(toArr, u, []);
  }
  if (u instanceof Float64Array) return u;
  if (Array.isArray(u)) {
    // Allow column/row 2-D matrix wrappers (1xN or Nx1) via flattening only when 1-D vector shape.
    if (u.length > 0 && Array.isArray(u[0])) {
      const flat: unknown[] = [];
      for (const row of u) {
        if (!Array.isArray(row)) {
          throw new TypeError(`polar: ${role} must be a 1-D array, Float64Array, or vector Matrix`);
        }
        for (const item of row) flat.push(item);
      }
      return flat;
    }
    return u;
  }
  throw new TypeError(`polar: ${role} must be an array, Float64Array, or Matrix`);
}

function extractAngles(raw: unknown): number[] {
  const seq = unwrapSequence(raw, 'theta');
  if (seq.length === 0) throw new RangeError('polar: theta must be non-empty');
  if (seq instanceof Float64Array) {
    const out = new Array<number>(seq.length);
    for (let i = 0; i < seq.length; i++) {
      const v = seq[i];
      if (!Number.isFinite(v)) throw new RangeError(`polar: theta[${i}] must be finite`);
      out[i] = v;
    }
    return out;
  }
  const hasUnit = seq.some((v) => isUnitInst(v));
  const out = new Array<number>(seq.length);
  for (let i = 0; i < seq.length; i++) {
    const v = seq[i];
    if (hasUnit) {
      if (!isUnitInst(v)) {
        throw new TypeError(`polar: theta cannot mix Unit and non-Unit values (at index ${i})`);
      }
      out[i] = angleToRadians(v, `theta[${i}]`);
    } else {
      if (typeof v !== 'number') {
        throw new TypeError(`polar: theta[${i}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`polar: theta[${i}] must be finite`);
      }
      out[i] = v;
    }
  }
  return out;
}

function extractRadii(raw: unknown): { values: number[]; unitLabel?: string } {
  const seq = unwrapSequence(raw, 'r');
  if (seq.length === 0) throw new RangeError('polar: r must be non-empty');
  if (seq instanceof Float64Array) {
    const out = new Array<number>(seq.length);
    for (let i = 0; i < seq.length; i++) {
      const v = seq[i];
      if (!Number.isFinite(v)) throw new RangeError(`polar: r[${i}] must be finite`);
      out[i] = v;
    }
    return { values: out };
  }
  const hasUnit = seq.some((v) => isUnitInst(v));
  if (!hasUnit) {
    const out = new Array<number>(seq.length);
    for (let i = 0; i < seq.length; i++) {
      const v = seq[i];
      if (typeof v !== 'number') {
        throw new TypeError(`polar: r[${i}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`polar: r[${i}] must be finite`);
      }
      out[i] = v;
    }
    return { values: out };
  }
  const first = seq[0];
  if (!isUnitInst(first)) {
    throw new TypeError('polar: r cannot mix Unit and non-Unit values (at index 0)');
  }
  if (first.value == null) throw new TypeError('polar: r[0] cannot be a valueless unit');
  const template = first.clone();
  template.value = null;
  template.clearExactSI();
  const out = new Array<number>(seq.length);
  for (let i = 0; i < seq.length; i++) {
    const v = seq[i];
    if (!isUnitInst(v)) {
      throw new TypeError(`polar: r cannot mix Unit and non-Unit values (at index ${i})`);
    }
    const n = unitNumericValue('polar', v, template, `r[${i}]`);
    if (!Number.isFinite(n)) throw new RangeError(`polar: r[${i}] must be finite`);
    out[i] = n;
  }
  return { values: out, unitLabel: template.formatUnits() };
}

function resolvePositiveInt(value: unknown, fallback: number, min: number, name: string): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number') throw new TypeError(`polar: ${name} must be an integer >= ${min}`);
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`polar: ${name} must be an integer >= ${min}`);
  }
  return value;
}

function resolveDataSeries(
  thetaRaw: unknown,
  rRaw: unknown,
  meta: { label?: string; color?: string; lineWidth: number; markers: boolean }
): ResolvedSeries {
  const thetas = extractAngles(thetaRaw);
  const { values: radii, unitLabel } = extractRadii(rRaw);
  if (thetas.length !== radii.length) {
    throw new RangeError(
      `polar: theta (length ${thetas.length}) and r (length ${radii.length}) must have the same length`
    );
  }
  const pts: Array<[number, number]> = new Array(thetas.length);
  let maxAbsR = 0;
  for (let i = 0; i < thetas.length; i++) {
    const rv = radii[i];
    const absR = Math.abs(rv);
    if (absR > maxAbsR) maxAbsR = absR;
    pts[i] = pol2xy(rv, thetas[i]);
  }
  return {
    runs: [pts],
    maxAbsR,
    label: meta.label,
    color: meta.color,
    lineWidth: meta.lineWidth,
    markers: meta.markers,
    rUnit: unitLabel,
  };
}

function resolveFunctionSeries(
  fn: unknown,
  opts: {
    thetaMin?: number | UnitInstance;
    thetaMax?: number | UnitInstance;
    samples?: number;
    label?: string;
    color?: string;
    lineWidth: number;
    markers: boolean;
  }
): ResolvedSeries {
  if (typeof fn !== 'function') {
    throw new TypeError('polar: callback must be a function');
  }
  const tMin = opts.thetaMin !== undefined ? angleToRadians(opts.thetaMin, 'thetaMin') : 0;
  const tMax =
    opts.thetaMax !== undefined ? angleToRadians(opts.thetaMax, 'thetaMax') : 2 * Math.PI;
  if (!(tMax > tMin)) {
    throw new RangeError('polar: thetaMax must be greater than thetaMin');
  }
  const samples = resolvePositiveInt(opts.samples, 200, 2, 'samples');
  const passUnit = isUnitInst(opts.thetaMin) || isUnitInst(opts.thetaMax);
  const angleTemplate = isUnitInst(opts.thetaMin)
    ? (() => {
        const c = opts.thetaMin.clone();
        c.value = null;
        c.clearExactSI();
        return c;
      })()
    : radUnit();

  let rUnitTemplate: UnitInstance | null | undefined = undefined;
  const runs: Array<Array<[number, number]>> = [];
  let current: Array<[number, number]> = [];
  let maxAbsR = 0;
  let finiteCount = 0;

  const span = tMax - tMin;
  const denom = samples - 1;
  for (let i = 0; i < samples; i++) {
    const th = i === denom ? tMax : tMin + (span * i) / denom;
    const arg: number | UnitInstance = passUnit ? new Unit(th, 'rad').to(angleTemplate) : th;
    const raw: unknown = Reflect.apply(fn, undefined, [arg]);

    let rv: number;
    if (rUnitTemplate === undefined) {
      if (isUnitInst(raw)) {
        if (raw.value == null) throw new TypeError('polar: callback returned a valueless unit');
        const c = raw.clone();
        c.value = null;
        c.clearExactSI();
        rUnitTemplate = c;
        rv = unitNumericValue('polar', raw, rUnitTemplate, 'r');
      } else if (typeof raw === 'number') {
        rUnitTemplate = null;
        rv = raw;
      } else {
        throw new TypeError('polar: callback must return a number or Unit');
      }
    } else if (rUnitTemplate !== null) {
      if (!isUnitInst(raw)) {
        throw new TypeError('polar: callback returned a non-Unit where a Unit was expected');
      }
      rv = unitNumericValue('polar', raw, rUnitTemplate, 'r');
    } else {
      if (typeof raw !== 'number') {
        throw new TypeError('polar: callback must return a number');
      }
      rv = raw;
    }

    if (Number.isFinite(rv)) {
      finiteCount++;
      const absR = Math.abs(rv);
      if (absR > maxAbsR) maxAbsR = absR;
      current.push(pol2xy(rv, th));
    } else if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length > 0) runs.push(current);
  if (finiteCount === 0) {
    throw new RangeError('polar: sampled function produced no finite radius values');
  }

  return {
    runs,
    maxAbsR,
    label: opts.label,
    color: opts.color,
    lineWidth: opts.lineWidth,
    markers: opts.markers,
    rUnit: rUnitTemplate ? rUnitTemplate.formatUnits() : undefined,
  };
}

function isPolarSeriesDescriptor(v: unknown): v is PolarSeries {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    !isUnitInst(v) &&
    !(v instanceof Float64Array) &&
    !isMatrix(v) &&
    ('fn' in v || 'theta' in v || 'r' in v)
  );
}

function isOptionsObj(v: unknown): v is PolarOptions {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    !isUnitInst(v) &&
    !(v instanceof Float64Array) &&
    !isMatrix(v)
  );
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function formatSpokeLabel(k: number, spokes: number, angleUnits: 'degrees' | 'radians'): string {
  if (angleUnits === 'radians') {
    if (k === 0) return '0';
    const numRaw = 2 * k;
    const g = gcdInt(numRaw, spokes);
    const num = numRaw / g;
    const den = spokes / g;
    if (den === 1) return num === 1 ? 'π' : `${num}π`;
    if (den <= 12) return `${num === 1 ? '' : num}π/${den}`;
    return fmt((2 * Math.PI * k) / spokes);
  }
  return `${fmt((360 * k) / spokes)}°`;
}

function computeRadialTicks(
  rMaxData: number,
  ringCount: number,
  explicitRMax?: number
): { ticks: number[]; rScaleMax: number } {
  if (explicitRMax !== undefined) {
    if (typeof explicitRMax !== 'number') {
      throw new TypeError('polar: rMax must be a positive finite number');
    }
    if (!Number.isFinite(explicitRMax) || explicitRMax <= 0) {
      throw new RangeError('polar: rMax must be a positive finite number');
    }
    const ticks = niceTicks(0, explicitRMax, ringCount).filter(
      (t) => t > 0 && t <= explicitRMax * (1 + 1e-9)
    );
    if (ticks.length === 0 || ticks[ticks.length - 1] < explicitRMax * (1 - 1e-9)) {
      ticks.push(explicitRMax);
    }
    return { ticks, rScaleMax: explicitRMax };
  }

  const target = rMaxData > 0 ? rMaxData : 1;
  const candidates = niceTicks(0, target, ringCount).filter((t) => t > 0);
  const ticks: number[] = [];
  for (const t of candidates) {
    ticks.push(t);
    if (t >= target * (1 - 1e-12)) break;
  }
  if (ticks.length === 0) {
    ticks.push(target);
  } else if (ticks[ticks.length - 1] < target * (1 - 1e-12)) {
    const step = ticks.length >= 2 ? ticks[ticks.length - 1] - ticks[ticks.length - 2] : ticks[0];
    ticks.push(Math.round((ticks[ticks.length - 1] + step) * 1e12) / 1e12);
  }
  return { ticks, rScaleMax: ticks[ticks.length - 1] };
}

function buildPolarScene(series: ResolvedSeries[], opts: PolarOptions): Scene {
  const width = opts.width ?? 420;
  const height = opts.height ?? 420;
  if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0) {
    throw new RangeError('polar: width must be a positive finite number');
  }
  if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) {
    throw new RangeError('polar: height must be a positive finite number');
  }
  const theme = THEMES[opts.theme ?? 'light'];
  const palette = opts.palette && opts.palette.length > 0 ? opts.palette : theme.series;
  const ringCount = resolvePositiveInt(opts.rings, 4, 1, 'rings');
  const spokes = resolvePositiveInt(opts.spokes, 8, 2, 'spokes');
  const angleUnits = opts.angleUnits ?? 'degrees';
  if (angleUnits !== 'degrees' && angleUnits !== 'radians') {
    throw new TypeError('polar: angleUnits must be "degrees" or "radians"');
  }

  const hasLegend = Boolean(opts.legend && series.some((s) => s.label));
  const topPad = opts.title ? 44 : 28;
  const bottomPad = 28;
  const leftPad = 44;
  const rightPad = hasLegend ? 132 : 44;
  const availW = Math.max(20, width - leftPad - rightPad);
  const availH = Math.max(20, height - topPad - bottomPad);
  const R = Math.min(availW, availH) / 2;
  const cx = leftPad + availW / 2;
  const cy = topPad + availH / 2;

  let rMaxData = 0;
  for (const s of series) {
    if (s.maxAbsR > rMaxData) rMaxData = s.maxAbsR;
  }
  const { ticks, rScaleMax } = computeRadialTicks(rMaxData, ringCount, opts.rMax);

  const prims: Prim[] = [];

  // Concentric radial rings (outer ring uses axis stroke, inner rings use grid stroke).
  for (let idx = 0; idx < ticks.length; idx++) {
    const t = ticks[idx];
    const rr = Math.round((t / rScaleMax) * R * 100) / 100;
    const isOuter = idx === ticks.length - 1;
    prims.push({
      k: 'circle',
      cx,
      cy,
      r: rr,
      fill: 'none',
      stroke: isOuter ? theme.axis : theme.grid,
      w: 1,
    });
  }

  // Radial spoke lines and angular labels.
  const labelOffset = 14;
  for (let k = 0; k < spokes; k++) {
    const angle = (2 * Math.PI * k) / spokes;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    prims.push({
      k: 'line',
      x1: cx,
      y1: cy,
      x2: cx + R * cosA,
      y2: cy - R * sinA,
      stroke: theme.grid,
      w: 1,
    });

    const lx = cx + (R + labelOffset) * cosA;
    const ly = cy - (R + labelOffset) * sinA + 4;
    const anchor: 'start' | 'middle' | 'end' =
      cosA > 0.2 ? 'start' : cosA < -0.2 ? 'end' : 'middle';
    prims.push({
      k: 'text',
      x: lx,
      y: ly,
      s: formatSpokeLabel(k, spokes, angleUnits),
      fill: theme.muted,
      anchor,
      size: 11,
    });
  }

  // Radial tick labels positioned along 22.5° (or half-spoke offset) so they don't overlap spokes.
  const tickAngle = Math.PI / spokes;
  const tickCos = Math.cos(tickAngle);
  const tickSin = Math.sin(tickAngle);
  const unitSuffix = opts.rLabel ?? series.find((s) => s.rUnit !== undefined)?.rUnit;
  for (let idx = 0; idx < ticks.length; idx++) {
    const t = ticks[idx];
    const rr = (t / rScaleMax) * R;
    const isOuter = idx === ticks.length - 1;
    const label = isOuter && unitSuffix ? `${fmt(t)} ${unitSuffix}` : fmt(t);
    prims.push({
      k: 'text',
      x: cx + rr * tickCos + 3,
      y: cy - rr * tickSin - 2,
      s: label,
      fill: theme.muted,
      anchor: 'start',
      size: 10,
    });
  }

  // Plot data curves.
  const toScreen = (pt: [number, number]): [number, number] => [
    cx + (pt[0] / rScaleMax) * R,
    cy - (pt[1] / rScaleMax) * R,
  ];

  for (let i = 0; i < series.length; i++) {
    const s = series[i];
    const color = s.color ?? palette[i % palette.length];
    for (const run of s.runs) {
      const screenPts = run.map(toScreen);
      if (screenPts.length >= 2) {
        prims.push({ k: 'polyline', pts: screenPts, stroke: color, w: s.lineWidth });
      }
      if (s.markers || screenPts.length === 1) {
        for (const p of screenPts) {
          prims.push({ k: 'circle', cx: p[0], cy: p[1], r: 2.5, fill: color });
        }
      }
    }
  }

  // Title.
  if (opts.title) {
    prims.push({
      k: 'text',
      x: width / 2,
      y: 22,
      s: opts.title,
      fill: theme.fg,
      anchor: 'middle',
      size: 14,
    });
  }

  // Legend.
  if (hasLegend) {
    let row = 0;
    for (let i = 0; i < series.length; i++) {
      const s = series[i];
      if (!s.label) continue;
      const ly = topPad + 8 + row * 16;
      const color = s.color ?? palette[i % palette.length];
      prims.push({ k: 'rect', x: width - rightPad + 14, y: ly - 8, w: 10, h: 10, fill: color });
      prims.push({
        k: 'text',
        x: width - rightPad + 28,
        y: ly + 1,
        s: s.label,
        fill: theme.fg,
        anchor: 'start',
        size: 11,
      });
      row++;
    }
  }

  return { width, height, bg: theme.bg, prims };
}

/**
 * Render a 2-D polar plot (`r` vs `θ`) as SVG (default) or TikZ (`format: 'tikz'`).
 *
 * Supports three call forms:
 * - `polar(theta, r, opts?)` — explicit polar data series (arrays, `Float64Array`, `Matrix`, or `Unit` arrays)
 * - `polar(fn, opts?)` — function sampling `r = fn(theta)` over `[thetaMin, thetaMax]` (default `[0, 2π]`)
 * - `polar(series, opts?)` — multiple overlaid polar series with optional labels and colors
 *
 * Negative radii are plotted cleanly via `(x, y) = (r cos θ, r sin θ)` (reflected through the origin).
 *
 * @param first - Angle series `theta`, callback `r = fn(theta)`, or array of {@link PolarSeries}
 * @param second - Radius series `r` (data form) or {@link PolarOptions} (function / multi-series forms)
 * @param third - {@link PolarOptions} (data form)
 * @returns SVG or TikZ string
 * @throws {TypeError} When inputs or options have invalid types or mismatched Units
 * @throws {RangeError} When series are empty, mismatched in length, non-finite, or bounds/counts are invalid
 */
export function polar(theta: PolarData, r: PolarData, opts?: PolarOptions): string;
export function polar(fn: PolarFunction, opts?: PolarOptions): string;
export function polar(series: readonly PolarSeries[], opts?: PolarOptions): string;
export function polar(
  first: PolarData | PolarFunction | readonly PolarSeries[],
  second?: PolarData | PolarOptions,
  third?: PolarOptions
): string {
  if (typeof first === 'function') {
    if (second !== undefined && !isOptionsObj(second)) {
      throw new TypeError('polar: options must be an object');
    }
    const opts: PolarOptions = second ?? {};
    const resolved = resolveFunctionSeries(first, {
      thetaMin: opts.thetaMin ?? opts.from,
      thetaMax: opts.thetaMax ?? opts.to,
      samples: opts.samples,
      lineWidth: 2,
      markers: Boolean(opts.markers),
    });
    return emit(buildPolarScene([resolved], opts), opts);
  }

  if (Array.isArray(first) && first.length > 0 && isPolarSeriesDescriptor(first[0])) {
    if (second !== undefined && !isOptionsObj(second)) {
      throw new TypeError('polar: options must be an object');
    }
    const opts: PolarOptions = second ?? {};
    const resolved: ResolvedSeries[] = [];
    for (let i = 0; i < first.length; i++) {
      const item: unknown = first[i];
      if (!isPolarSeriesDescriptor(item)) {
        throw new TypeError(`polar: series[${i}] must specify { theta, r } or { fn }`);
      }
      const lw = item.lineWidth ?? 2;
      if (typeof lw !== 'number' || !Number.isFinite(lw) || lw <= 0) {
        throw new RangeError(`polar: series[${i}].lineWidth must be a positive finite number`);
      }
      const markers = item.markers ?? Boolean(opts.markers);
      if (item.fn !== undefined) {
        resolved.push(
          resolveFunctionSeries(item.fn, {
            thetaMin: item.thetaMin ?? opts.thetaMin ?? opts.from,
            thetaMax: item.thetaMax ?? opts.thetaMax ?? opts.to,
            samples: item.samples ?? opts.samples,
            label: item.label,
            color: item.color,
            lineWidth: lw,
            markers,
          })
        );
      } else if (item.theta !== undefined && item.r !== undefined) {
        resolved.push(
          resolveDataSeries(item.theta, item.r, {
            label: item.label,
            color: item.color,
            lineWidth: lw,
            markers,
          })
        );
      } else {
        throw new TypeError(`polar: series[${i}] must specify { theta, r } or { fn }`);
      }
    }
    return emit(buildPolarScene(resolved, opts), opts);
  }

  // Empty array with no second data array (e.g. polar([]) or polar([], opts)).
  if (
    Array.isArray(first) &&
    first.length === 0 &&
    (second === undefined || isOptionsObj(second))
  ) {
    throw new RangeError('polar: series list must be non-empty');
  }

  if (second === undefined) {
    throw new TypeError('polar: expected (theta, r, opts?), (fn, opts?), or (series[], opts?)');
  }
  if (third !== undefined && !isOptionsObj(third)) {
    throw new TypeError('polar: options must be an object');
  }
  const opts: PolarOptions = third ?? {};
  const resolved = resolveDataSeries(first, second, {
    lineWidth: 2,
    markers: Boolean(opts.markers),
  });
  return emit(buildPolarScene([resolved], opts), opts);
}
