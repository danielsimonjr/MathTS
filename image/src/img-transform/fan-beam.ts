/**
 * Fan-beam projections: `fanbeam`, `para2fan`, `fan2para`, `ifanbeam` (MATLAB).
 *
 * The vertex of the fan is at distance `D` from the image origin. The ray of the rotation angle
 * `beta` and the fan angle `gamma` is the parallel ray with `theta = beta + gamma` and
 * `rho = D sin(gamma)` (Kak and Slaney, *Principles of Computerized Tomographic Imaging*,
 * section 3.4). Rays are resampled by linear interpolation in both coordinates.
 *
 * @packageDocumentation
 */

import { type Image2D, assert2DImage, assertImgPositiveNumber } from '../img-core/types.js';
import { type IradonOptions, iradon, radon } from './radon-projection.js';

/** Arrangement of the fan sensors: equal angles (`'arc'`) or equal distances (`'line'`). */
export type FanSensorGeometry = 'arc' | 'line';

/** Options that describe a fan-beam geometry. */
export interface FanGeometryOptions {
  /** `'arc'` (default) or `'line'`. */
  fanSensorGeometry?: FanSensorGeometry;
  /**
   * Spacing of the sensors: degrees for `'arc'`; for `'line'`, pixels on the line through the
   * image origin. Default 1.
   */
  fanSensorSpacing?: number;
  /** Rotation angles over the full circle (`'cycle'`, default) or the shortest range that measures every ray. */
  fanCoverage?: 'cycle' | 'minimal';
}

/** Options for {@link fanbeam}. */
export interface FanbeamOptions extends FanGeometryOptions {
  /** Step of the rotation angle in degrees. Default 1. */
  fanRotationIncrement?: number;
}

/** Options for {@link para2fan}. */
export interface Para2fanOptions extends FanGeometryOptions {
  /** Step of the fan rotation in degrees. Default: `parallelRotationIncrement`. */
  fanRotationIncrement?: number;
  /** Range of the parallel angles: 180 degrees (`'halfcycle'`, default) or 360 (`'cycle'`). */
  parallelCoverage?: 'halfcycle' | 'cycle';
  /** Step of the parallel angles in degrees. Default: the coverage divided by the columns. */
  parallelRotationIncrement?: number;
  /** Spacing of the parallel sensors in pixels. Default 1. */
  parallelSensorSpacing?: number;
}

/** Options for {@link fan2para}. */
export interface Fan2paraOptions extends FanGeometryOptions {
  /** Step of the fan rotation in degrees. Default: 360 divided by the columns for `'cycle'`, 1 for `'minimal'`. */
  fanRotationIncrement?: number;
  /** Range of the result: 180 degrees (`'halfcycle'`, default) or 360 (`'cycle'`). */
  parallelCoverage?: 'halfcycle' | 'cycle';
  /** Step of the parallel angles in degrees. Default: `fanRotationIncrement`. */
  parallelRotationIncrement?: number;
  /** Spacing of the parallel sensors in pixels. Default: that of the central fan sensors. */
  parallelSensorSpacing?: number;
}

/** Options for {@link ifanbeam}. */
export interface IfanbeamOptions extends Fan2paraOptions, IradonOptions {}

/** Projections with the coordinates of their rows and columns. */
export interface FanProjections {
  /** Projections: one row per sensor, one column per rotation angle. */
  F: number[][];
  /** Position of each sensor: degrees (`'arc'`) or pixels (`'line'`). */
  sensorPositions: number[];
  /** Rotation angle of each column, in degrees. */
  rotationAngles: number[];
}

/** Parallel projections with the coordinates of their rows and columns. */
export interface ParallelProjections {
  /** Projections: one row per sensor, one column per angle. */
  P: number[][];
  /** Position of each sensor, in pixels. */
  sensorPositions: number[];
  /** Angle of each column, in degrees. */
  rotationAngles: number[];
}

const DEG = 180 / Math.PI;

interface Geometry {
  line: boolean;
  spacing: number;
}

function readGeometry(fn: string, options: FanGeometryOptions): Geometry {
  const g = options.fanSensorGeometry ?? 'arc';
  if (g !== 'arc' && g !== 'line') {
    throw new TypeError(`${fn}: fanSensorGeometry must be 'arc' or 'line'`);
  }
  const coverage = options.fanCoverage ?? 'cycle';
  if (coverage !== 'cycle' && coverage !== 'minimal') {
    throw new TypeError(`${fn}: fanCoverage must be 'cycle' or 'minimal'`);
  }
  return {
    line: g === 'line',
    spacing: assertImgPositiveNumber(fn, 'fanSensorSpacing', options.fanSensorSpacing ?? 1),
  };
}

function readCoverage(fn: string, coverage: unknown): number {
  if (coverage === undefined || coverage === 'halfcycle') return 180;
  if (coverage === 'cycle') return 360;
  throw new TypeError(`${fn}: parallelCoverage must be 'halfcycle' or 'cycle'`);
}

/** Fan angle in radians of a sensor position. */
const fanAngle = (g: Geometry, position: number, D: number): number =>
  g.line ? Math.atan(position / D) : position / DEG;

/** Sensor position of a fan angle in radians. */
const sensorAt = (g: Geometry, gamma: number, D: number): number =>
  g.line ? D * Math.tan(gamma) : gamma * DEG;

/** The angles `0, step, 2 step, ...` below `range` (with a tolerance for the last one). */
function angleGrid(range: number, step: number): number[] {
  return Array.from({ length: Math.ceil(range / step - 1e-9) }, (_, i) => i * step);
}

/** Projections on a regular grid that covers the full circle, read by bilinear interpolation. */
interface Sinogram {
  /** Values, row by row. */
  data: Float64Array;
  rows: number;
  cols: number;
  /** Row of the central sensor. */
  middle: number;
  /** Distance between the sensors. */
  rowStep: number;
  /** Angle between the columns, in degrees. */
  colStep: number;
  /** `false` when the columns end before the full circle: the angle does not wrap. */
  periodic: boolean;
}

/** Grid cell below `x` and the fraction above it; a value within 1e-9 of a node is the node. */
function split(x: number): [number, number] {
  const i = Math.floor(x + 1e-9);
  const t = x - i;
  return [i, t < 1e-9 ? 0 : t];
}

/** Value at a sensor position and an angle in degrees; positions outside the sensors give 0. */
function readSinogram(s: Sinogram, position: number, angle: number): number {
  const [c0, tc] = split(angle / s.colStep);
  const [r0, tr] = split(position / s.rowStep + s.middle);
  const cell = (r: number, c: number): number => {
    if (r < 0 || r >= s.rows) return 0;
    const col = s.periodic
      ? ((c % s.cols) + s.cols) % s.cols
      : Math.min(s.cols - 1, Math.max(0, c));
    return s.data[r * s.cols + col];
  };
  const column = (c: number): number =>
    tr === 0 ? cell(r0, c) : cell(r0, c) * (1 - tr) + cell(r0 + 1, c) * tr;
  return tc === 0 ? column(c0) : column(c0) * (1 - tc) + column(c0 + 1) * tc;
}

/** Largest distance from the central sensor that both sides reach. */
const reachOf = (s: Sinogram): number => Math.min(s.middle, s.rows - 1 - s.middle) * s.rowStep;

/** Checks that `cols` columns of `step` degrees cover `range`. */
function assertCoverage(fn: string, cols: number, step: number, range: number): void {
  if (Math.abs(step * cols - range) > 1e-6 * range) {
    throw new RangeError(`${fn}: ${cols} columns of ${step} degrees do not cover ${range} degrees`);
  }
}

/** Parallel projections over the full circle: `P(theta + 180, rho) = P(theta, -rho)`. */
function parallelSinogram(
  fn: string,
  P: Image2D,
  cycle: number,
  rowStep: number,
  increment: number | undefined
): Sinogram {
  const { rows, cols, data } = assert2DImage(fn, P);
  const colStep = assertImgPositiveNumber(
    fn,
    'parallelRotationIncrement',
    increment ?? cycle / cols
  );
  assertCoverage(fn, cols, colStep, cycle);
  const middle = Math.floor((rows - 1) / 2);
  const base = { rows, middle, rowStep, colStep, periodic: true };
  if (cycle === 360) return { ...base, cols, data };
  const full = new Float64Array(2 * rows * cols);
  for (let r = 0; r < rows; r++) {
    const mirror = 2 * middle - r;
    for (let c = 0; c < cols; c++) {
      full[2 * r * cols + c] = data[r * cols + c];
      full[(2 * r + 1) * cols + c] = mirror < 0 || mirror >= rows ? 0 : data[mirror * cols + c];
    }
  }
  return { ...base, cols: 2 * cols, data: full };
}

/**
 * Converts parallel projections to fan-beam projections (MATLAB `para2fan`).
 *
 * The sensors sit at multiples of `fanSensorSpacing`, as far out as the rays stay inside the
 * parallel data.
 *
 * @param P - Parallel projections: one row per sensor, one column per angle, as `radon` returns
 * @param D - Distance from the fan vertex to the image origin, in pixels
 * @param options - Geometry of both projections
 * @returns Fan projections and their coordinates
 */
export function para2fan(P: Image2D, D: number, options: Para2fanOptions = {}): FanProjections {
  const fn = 'para2fan';
  const g = readGeometry(fn, options);
  const cycle = readCoverage(fn, options.parallelCoverage);
  const dist = assertImgPositiveNumber(fn, 'D', D);
  const rowStep = assertImgPositiveNumber(
    fn,
    'parallelSensorSpacing',
    options.parallelSensorSpacing ?? 1
  );
  const table = parallelSinogram(fn, P, cycle, rowStep, options.parallelRotationIncrement);
  const step = assertImgPositiveNumber(
    fn,
    'fanRotationIncrement',
    options.fanRotationIncrement ?? table.colStep
  );
  const reach = reachOf(table);
  if (reach >= dist) {
    throw new RangeError(`${fn}: D must be larger than the extent of the projections (${reach})`);
  }
  const n = Math.floor(sensorAt(g, Math.asin(reach / dist), dist) / g.spacing + 1e-9);
  const sensorPositions = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * g.spacing);
  const gammas = sensorPositions.map((s) => fanAngle(g, s, dist));
  const span = 2 * gammas[2 * n] * DEG;
  const minimal = options.fanCoverage === 'minimal';
  const rotationAngles = angleGrid(minimal ? Math.min(360, 180 + span + step) : 360, step);
  return {
    F: gammas.map((gamma) =>
      rotationAngles.map((beta) => readSinogram(table, dist * Math.sin(gamma), beta + gamma * DEG))
    ),
    sensorPositions,
    rotationAngles,
  };
}

/**
 * Fan-beam projections of an image (MATLAB `fanbeam`): the parallel projections of `radon`,
 * resampled by {@link para2fan}.
 *
 * @param image - Image
 * @param D - Distance from the fan vertex to the image origin, in pixels; larger than the reach
 *   of the parallel projections (half the image diagonal plus about two pixels)
 * @param options - Fan geometry
 * @returns Fan projections and their coordinates
 */
export function fanbeam(image: Image2D, D: number, options: FanbeamOptions = {}): FanProjections {
  const fn = 'fanbeam';
  assert2DImage(fn, image);
  assertImgPositiveNumber(fn, 'D', D);
  const step = assertImgPositiveNumber(
    fn,
    'fanRotationIncrement',
    options.fanRotationIncrement ?? 1
  );
  const n = Math.ceil(180 / step - 1e-9);
  const { R } = radon(
    image,
    Array.from({ length: n }, (_, i) => (i * 180) / n)
  );
  return para2fan(R, D, {
    fanCoverage: options.fanCoverage,
    fanSensorGeometry: options.fanSensorGeometry,
    fanSensorSpacing: options.fanSensorSpacing,
    fanRotationIncrement: step,
  });
}

/**
 * Converts fan-beam projections to parallel projections (MATLAB `fan2para`).
 *
 * @param F - Fan projections: one row per sensor, one column per rotation angle; the middle row is
 *   the central sensor
 * @param D - Distance from the fan vertex to the image origin, in pixels
 * @param options - Geometry of both projections
 * @returns Parallel projections and their coordinates
 */
export function fan2para(
  F: Image2D,
  D: number,
  options: Fan2paraOptions = {}
): ParallelProjections {
  const fn = 'fan2para';
  const g = readGeometry(fn, options);
  const { rows, cols, data } = assert2DImage(fn, F);
  const dist = assertImgPositiveNumber(fn, 'D', D);
  const minimal = options.fanCoverage === 'minimal';
  const colStep = assertImgPositiveNumber(
    fn,
    'fanRotationIncrement',
    options.fanRotationIncrement ?? (minimal ? 1 : 360 / cols)
  );
  const fan: Sinogram = {
    data,
    rows,
    cols,
    middle: Math.floor((rows - 1) / 2),
    rowStep: g.spacing,
    colStep,
    periodic: !minimal,
  };
  const widest = fanAngle(g, reachOf(fan), dist);
  if (widest >= Math.PI / 2)
    throw new RangeError(`${fn}: the fan must be narrower than 180 degrees`);
  const lastAngle = (cols - 1) * colStep;
  if (!minimal) {
    assertCoverage(fn, cols, colStep, 360);
  } else if (lastAngle + 1e-6 < Math.min(360 - colStep, 180 + 2 * widest * DEG)) {
    throw new RangeError(`${fn}: the rotation angles do not cover 180 degrees plus the fan angle`);
  }
  const step = assertImgPositiveNumber(
    fn,
    'parallelRotationIncrement',
    options.parallelRotationIncrement ?? colStep
  );
  const spacing = assertImgPositiveNumber(
    fn,
    'parallelSensorSpacing',
    options.parallelSensorSpacing ?? dist * Math.sin(fanAngle(g, g.spacing, dist))
  );
  const n = Math.floor((dist * Math.sin(widest)) / spacing + 1e-9);
  const sensorPositions = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * spacing);
  const rotationAngles = angleGrid(readCoverage(fn, options.parallelCoverage), step);
  const wrap = (a: number): number => {
    const m = ((a % 360) + 360) % 360;
    return m > 360 - 1e-9 ? 0 : m;
  };
  return {
    P: sensorPositions.map((rho) => {
      const gamma = Math.asin(rho / dist);
      return rotationAngles.map((theta) => {
        const beta = wrap(theta - gamma * DEG);
        if (!minimal || beta <= lastAngle) return readSinogram(fan, sensorAt(g, gamma, dist), beta);
        // The same line, seen from the other side: (beta + 180 + 2 gamma, -gamma).
        return readSinogram(fan, sensorAt(g, -gamma, dist), wrap(theta + 180 + gamma * DEG));
      });
    }),
    sensorPositions,
    rotationAngles,
  };
}

/**
 * Reconstructs an image from fan-beam projections (MATLAB `ifanbeam`): resamples them to parallel
 * projections with a sensor spacing of one pixel and applies `iradon`.
 *
 * @param F - Fan projections: one row per sensor, one column per rotation angle
 * @param D - Distance from the fan vertex to the image origin, in pixels
 * @param options - Fan geometry, and the interpolation, filter, frequency scaling and output size
 *   of `iradon`
 * @returns Square image
 */
export function ifanbeam(F: Image2D, D: number, options: IfanbeamOptions = {}): number[][] {
  const { interpolation, filter, frequencyScaling, outputSize, ...fan } = options;
  const { P, rotationAngles } = fan2para(F, D, {
    ...fan,
    parallelSensorSpacing: fan.parallelSensorSpacing ?? 1,
  });
  return iradon(P, rotationAngles, { interpolation, filter, frequencyScaling, outputSize });
}
