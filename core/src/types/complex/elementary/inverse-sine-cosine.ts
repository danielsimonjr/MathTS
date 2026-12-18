import {
  type ComplexOut,
  DBL_EPSILON,
  RECIP_EPSILON,
  A_CROSSOVER,
  B_CROSSOVER,
  FOUR_SQRT_MIN,
  QUARTER_SQRT_MAX,
  SQRT_MIN,
  SQRT_6_EPSILON,
  PIO2,
  DBL_MAX,
  signbit,
  copyComponentSign as copysign,
  componentHypot as hypot,
} from './helpers.js';

// =============================================================================
// asinh, asin, acos, acosh (Hull, Fairgrieve and Tang 1997; catrig.c)
// =============================================================================

/** f(a, b) = (hypot(a, b) − b)/2, without cancellation; `h` is hypot(a, b). */
function hullF(a: number, b: number, h: number): number {
  if (b < 0) return (h - b) / 2;
  if (b === 0) return a / 2;
  return (a * a) / (h + b) / 2;
}

// Outputs of `doHardWork`.
export let hwRx = 0;

export let hwBUsable = false;

export let hwB = 0;

export let hwSqrtA2my2 = 0;

export let hwNewY = 0;

/**
 * The core of Hull et al. for x, y ≥ 0 and below 2^52. Sets `hwRx = Re(asinh(x + iy))`, and
 * either `hwB = y/A` (when usable, `Im = asin(B)`) or `hwSqrtA2my2 = √(A² − y²)` with a possibly
 * rescaled `hwNewY` (then `Im = atan2(new_y, √(A² − y²))`).
 *
 * With `R = |z + i|`, `S = |z − i|`, `A = (R + S)/2 ≥ 1`, `B = y/A`:
 * `Re asinh = ln(A + √(A² − 1))`, `Im asinh = asin(B)`. Near the segment [−i, i] (A ≈ 1) the real
 * part is `log1p(A − 1 + √((A − 1)(A + 1)))` with `A − 1 = f(x, 1 + y) + f(x, 1 − y)`; near the
 * cuts (B ≈ 1) the imaginary part is `atan2(y, √((A + y)(A − y)))` with
 * `A − y = f(x, y + 1) + f(x, y − 1)`. The remaining branches avoid underflow.
 *
 * `ym1` is `y − 1`, the distance of `y` from the branch point, and is the only form in which the
 * algorithm reads it. For an exact input it is `y − 1` itself (exact by Sterbenz's lemma where it
 * matters); the reciprocal composites (`asec`, `acsc`, `asech`, `acsch`) pass the value computed
 * from z instead of from the rounded 1/z (see `reciprocalUnitGap`).
 */
export function doHardWork(x: number, y: number, ym1: number): void {
  const R = hypot(x, y + 1);
  const S = hypot(x, ym1);
  let A = (R + S) / 2;
  if (A < 1) A = 1;

  if (A < A_CROSSOVER) {
    if (ym1 === 0 && x < (DBL_EPSILON * DBL_EPSILON) / 128) {
      hwRx = Math.sqrt(x);
    } else if (x >= DBL_EPSILON * Math.abs(ym1)) {
      const Am1 = hullF(x, 1 + y, R) + hullF(x, -ym1, S);
      hwRx = Math.log1p(Am1 + Math.sqrt(Am1 * (A + 1)));
    } else if (ym1 < 0) {
      hwRx = x / Math.sqrt(-ym1 * (1 + y));
    } else {
      hwRx = Math.log1p(ym1 + Math.sqrt(ym1 * (y + 1)));
    }
  } else {
    hwRx = Math.log(A + Math.sqrt(A * A - 1));
  }

  hwNewY = y;

  if (y < FOUR_SQRT_MIN) {
    hwBUsable = false;
    hwSqrtA2my2 = A * (2 / DBL_EPSILON);
    hwNewY = y * (2 / DBL_EPSILON);
    return;
  }

  hwB = y / A;
  hwBUsable = true;

  if (hwB > B_CROSSOVER) {
    hwBUsable = false;
    if (ym1 === 0 && x < DBL_EPSILON / 128) {
      hwSqrtA2my2 = Math.sqrt(x) * Math.sqrt((A + y) / 2);
    } else if (x >= DBL_EPSILON * Math.abs(ym1)) {
      const Amy = hullF(x, y + 1, R) + hullF(x, ym1, S);
      hwSqrtA2my2 = Math.sqrt(Amy * (A + y));
    } else if (ym1 > 0) {
      hwSqrtA2my2 = (x * (4 / DBL_EPSILON / DBL_EPSILON) * y) / Math.sqrt((y + 1) * ym1);
      hwNewY = y * (4 / DBL_EPSILON / DBL_EPSILON);
    } else {
      hwSqrtA2my2 = Math.sqrt(-ym1 * (1 + y));
    }
  }
}

/** `ln|z|` and `arg z` for |z| above about 2^52 (catrig.c `clog_for_large_values`). */
function logLarge(x: number, y: number, out: ComplexOut): void {
  let ax = Math.abs(x);
  let ay = Math.abs(y);
  if (ax < ay) {
    const t = ax;
    ax = ay;
    ay = t;
  }
  out.im = Math.atan2(y, x);
  if (ax > DBL_MAX / 2) {
    out.re = Math.log(hypot(x / Math.E, y / Math.E)) + 1;
  } else if (ax > QUARTER_SQRT_MAX || ay < SQRT_MIN) {
    out.re = Math.log(hypot(x, y));
  } else {
    out.re = Math.log(ax * ax + ay * ay) / 2;
  }
}

/**
 * asinh(x + iy) into `out` (Hull, Fairgrieve and Tang 1997, via catrig.c `casinh`).
 *
 * `asinh(z) = sign(x)·ln(A + √(A² − 1)) + i·asin(B)` (see `doHardWork`). For |z| above 2^52,
 * `asinh(z) = sign(x)·(ln(2|z|) + i·arg(sign(x)·z))` to within an ulp; below
 * √(6ε)/4, `asinh(z) = z`. C99 G.6.2.2 special values.
 */
export function complexAsinhParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (x !== x || y !== y) {
    if (ax === Infinity) {
      out.re = x;
      out.im = y + y;
    } else if (ay === Infinity) {
      out.re = y;
      out.im = x + x;
    } else if (y === 0) {
      out.re = x + x;
      out.im = y;
    } else {
      out.re = NaN;
      out.im = NaN;
    }
    return;
  }
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    if (!signbit(x)) logLarge(x, y, out);
    else logLarge(-x, -y, out);
    out.re = copysign(out.re + Math.LN2, x);
    out.im = copysign(out.im, y);
    return;
  }
  if ((x === 0 && y === 0) || (ax < SQRT_6_EPSILON / 4 && ay < SQRT_6_EPSILON / 4)) {
    out.re = x;
    out.im = y;
    return;
  }
  doHardWork(ax, ay, ay - 1);
  const ry = hwBUsable ? Math.asin(hwB) : Math.atan2(hwNewY, hwSqrtA2my2);
  out.re = copysign(hwRx, x);
  out.im = copysign(ry, y);
}

/** asin(z) = swap(asinh(swap(z))), swap(x + iy) = y + ix (catrig.c `casin`). */
export function complexAsinParts(x: number, y: number, out: ComplexOut): void {
  complexAsinhParts(y, x, out);
  const re = out.re;
  out.re = out.im;
  out.im = re;
}

/**
 * acos(x + iy) into `out` (catrig.c `cacos`, Hull et al.): `π/2 − asin(z)` computed so that it is
 * accurate near z = 1, from the same `A` and `B`: `Re = acos(B)` or `atan2(√(A² − x²), x)`,
 * `Im = −sign(y)·ln(A + √(A² − 1))`. C99 G.6.1.1 special values.
 */
export function complexAcosParts(x: number, y: number, out: ComplexOut): void {
  const sx = signbit(x);
  const sy = signbit(y);
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (x !== x || y !== y) {
    if (ax === Infinity) {
      out.re = y + y;
      out.im = -Infinity;
    } else if (ay === Infinity) {
      out.re = x + x;
      out.im = -y;
    } else if (x === 0) {
      out.re = PIO2;
      out.im = y + y;
    } else {
      out.re = NaN;
      out.im = NaN;
    }
    return;
  }
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    logLarge(x, y, out);
    const rx = Math.abs(out.im);
    const ry = out.re + Math.LN2;
    out.re = rx;
    out.im = sy ? ry : -ry;
    return;
  }
  if (x === 1 && y === 0) {
    out.re = 0;
    out.im = -y;
    return;
  }
  if (ax < SQRT_6_EPSILON / 4 && ay < SQRT_6_EPSILON / 4) {
    // π/2 − z, with π/2 split in two so that x below an ulp of π/2 still counts.
    out.re = PIO2 - (x - 6.123233995736766e-17);
    out.im = -y;
    return;
  }
  doHardWork(ay, ax, ax - 1);
  const ry = hwRx;
  let rx: number;
  if (hwBUsable) {
    rx = sx ? Math.acos(-hwB) : Math.acos(hwB);
  } else {
    rx = sx ? Math.atan2(hwSqrtA2my2, -hwNewY) : Math.atan2(hwSqrtA2my2, hwNewY);
  }
  out.re = rx;
  out.im = sy ? ry : -ry;
}

/** acosh(z) = ±i·acos(z) with Re ≥ 0 (catrig.c `cacosh`; C99 G.6.2.1). */
export function complexAcoshParts(x: number, y: number, out: ComplexOut): void {
  complexAcosParts(x, y, out);
  const rx = out.re;
  const ry = out.im;
  if (rx !== rx && ry !== ry) {
    out.re = ry;
    out.im = rx;
  } else if (rx !== rx) {
    out.re = Math.abs(ry);
    out.im = rx;
  } else if (ry !== ry) {
    out.re = ry;
    out.im = ry;
  } else {
    out.re = Math.abs(ry);
    out.im = copysign(rx, y);
  }
}
