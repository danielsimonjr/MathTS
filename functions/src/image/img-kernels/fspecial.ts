/**
 * 2-D and 3-D predefined image filter kernel generators
 * (MATLAB `fspecial` and `fspecial3` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  flatTo2D,
  flatTo3D,
  normalizeAxisParam,
} from '../img-core/types.js';

/** Supported 2-D kernel types for {@link fspecial}. */
export type FspecialType =
  | 'average'
  | 'disk'
  | 'gaussian'
  | 'laplacian'
  | 'log'
  | 'motion'
  | 'prewitt'
  | 'sobel'
  | 'unsharp';

/** Supported 3-D kernel types for {@link fspecial3}. */
export type Fspecial3Type =
  'average' | 'ellipsoid' | 'gaussian' | 'laplacian' | 'log' | 'prewitt' | 'sobel';

/** Antiderivative of `sqrt(r^2 - u^2)` for exact disk-square intersection area. */
function circleArcIntegral(u: number, r: number): number {
  const ratio = Math.max(-1, Math.min(1, u / r));
  return 0.5 * (u * Math.sqrt(Math.max(0, r * r - u * u)) + r * r * Math.asin(ratio));
}

/** Exact area of `{ (u, v) in [a, b] x [c, d] : u^2 + v^2 <= r^2 }` for `0 <= a <= b`, `0 <= c <= d`. */
function firstQuadrantRectCircleArea(
  a: number,
  b: number,
  c: number,
  d: number,
  r: number
): number {
  if (a >= b || c >= d || a >= r || c >= r) return 0;
  const bClamped = Math.min(b, r);
  const r2 = r * r;
  const u1Raw = d < r ? Math.sqrt(Math.max(0, r2 - d * d)) : 0;
  const u2Raw = c < r ? Math.sqrt(Math.max(0, r2 - c * c)) : 0;
  const u1 = Math.max(a, Math.min(bClamped, u1Raw));
  const u2 = Math.max(a, Math.min(bClamped, u2Raw));
  let area = (u1 - a) * (d - c);
  if (u2 > u1) {
    area += circleArcIntegral(u2, r) - circleArcIntegral(u1, r) - c * (u2 - u1);
  }
  return Math.max(0, area);
}

/** Exact area of intersection of pixel square `[cx - 0.5, cx + 0.5] x [cy - 0.5, cy + 0.5]` with disk of radius `r`. */
function pixelDiskOverlap(cx: number, cy: number, r: number): number {
  const xSegs: [number, number][] = [];
  const x0 = cx - 0.5;
  const x1 = cx + 0.5;
  if (x1 <= 0) {
    xSegs.push([-x1, -x0]);
  } else if (x0 >= 0) {
    xSegs.push([x0, x1]);
  } else {
    xSegs.push([0, -x0], [0, x1]);
  }

  const ySegs: [number, number][] = [];
  const y0 = cy - 0.5;
  const y1 = cy + 0.5;
  if (y1 <= 0) {
    ySegs.push([-y1, -y0]);
  } else if (y0 >= 0) {
    ySegs.push([y0, y1]);
  } else {
    ySegs.push([0, -y0], [0, y1]);
  }

  let total = 0;
  for (const [xa, xb] of xSegs) {
    for (const [ya, yb] of ySegs) {
      total += firstQuadrantRectCircleArea(xa, xb, ya, yb, r);
    }
  }
  return total;
}

/**
 * Generates predefined 2-D image filter kernels (MATLAB `fspecial` parity).
 *
 * Supported types and optional arguments:
 * - `'average'`: `(hsize = [3, 3])`
 * - `'disk'`: `(radius = 5)` — exact geometric pixel-area overlap with a circular disk
 * - `'gaussian'`: `(hsize = [3, 3], sigma = 0.5)`
 * - `'laplacian'`: `(alpha = 0.2)` — 3x3 discrete Laplacian (`alpha in [0, 1]`)
 * - `'log'`: `(hsize = [5, 5], sigma = 0.5)` — zero-mean Laplacian of Gaussian
 * - `'motion'`: `(len = 9, theta = 0)` — linear camera-motion PSF at `theta` degrees
 * - `'prewitt'`: 3x3 horizontal edge-emphasizing Prewitt filter
 * - `'sobel'`: 3x3 horizontal edge-emphasizing Sobel filter
 * - `'unsharp'`: `(alpha = 0.2)` — 3x3 unsharp contrast enhancement filter (`alpha in [0, 1]`)
 *
 * @param type - Filter family name
 * @param param1 - First type-specific parameter (size, radius, alpha, or motion length)
 * @param param2 - Second type-specific parameter (sigma or motion angle in degrees)
 * @returns 2-D numeric filter kernel
 */
export function fspecial(
  type: FspecialType,
  param1?: number | readonly [number, number],
  param2?: number
): Image2D {
  switch (type) {
    case 'average': {
      const dims = normalizeAxisParam('fspecial', 'hsize', param1 ?? [3, 3], 2);
      const h = assertImagePositiveInt('fspecial', 'hsize[0]', dims[0]);
      const w = assertImagePositiveInt('fspecial', 'hsize[1]', dims[1]);
      const val = 1 / (h * w);
      return Array.from({ length: h }, () => new Array<number>(w).fill(val));
    }

    case 'disk': {
      const r = assertImgPositiveNumber('fspecial', 'radius', param1 ?? 5);
      const cr = Math.ceil(r);
      const size = 2 * cr + 1;
      const buf = new Float64Array(size * size);
      let sum = 0;
      for (let row = 0; row < size; row++) {
        const cy = row - cr;
        for (let col = 0; col < size; col++) {
          const cx = col - cr;
          const area = pixelDiskOverlap(cx, cy, r);
          buf[row * size + col] = area;
          sum += area;
        }
      }
      if (sum > 0) {
        for (let i = 0; i < buf.length; i++) buf[i] = buf[i]! / sum;
      }
      return flatTo2D(buf, size, size);
    }

    case 'gaussian': {
      const dims = normalizeAxisParam('fspecial', 'hsize', param1 ?? [3, 3], 2);
      const h = assertImagePositiveInt('fspecial', 'hsize[0]', dims[0]);
      const w = assertImagePositiveInt('fspecial', 'hsize[1]', dims[1]);
      const sigma = assertImgPositiveNumber('fspecial', 'sigma', param2 ?? 0.5);
      const twoS2 = 2 * sigma * sigma;
      const cy = (h - 1) / 2;
      const cx = (w - 1) / 2;
      const buf = new Float64Array(h * w);
      let maxVal = 0;
      for (let r = 0; r < h; r++) {
        const y = r - cy;
        for (let c = 0; c < w; c++) {
          const x = c - cx;
          const v = Math.exp(-(x * x + y * y) / twoS2);
          buf[r * w + c] = v;
          if (v > maxVal) maxVal = v;
        }
      }
      const cutoff = Number.EPSILON * maxVal;
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        if (buf[i]! < cutoff) buf[i] = 0;
        sum += buf[i]!;
      }
      if (sum > 0) {
        for (let i = 0; i < buf.length; i++) buf[i] = buf[i]! / sum;
      }
      return flatTo2D(buf, h, w);
    }

    case 'laplacian': {
      const alpha = assertImageFiniteNumber('fspecial', 'alpha', param1 ?? 0.2);
      if (alpha < 0 || alpha > 1) {
        throw new RangeError('fspecial: laplacian alpha must be in [0, 1]');
      }
      const s = 4 / (alpha + 1);
      const corner = (alpha / 4) * s;
      const edge = ((1 - alpha) / 4) * s;
      const center = -s;
      return [
        [corner, edge, corner],
        [edge, center, edge],
        [corner, edge, corner],
      ];
    }

    case 'log': {
      const dims = normalizeAxisParam('fspecial', 'hsize', param1 ?? [5, 5], 2);
      const h = assertImagePositiveInt('fspecial', 'hsize[0]', dims[0]);
      const w = assertImagePositiveInt('fspecial', 'hsize[1]', dims[1]);
      const sigma = assertImgPositiveNumber('fspecial', 'sigma', param2 ?? 0.5);
      const s2 = sigma * sigma;
      const s4 = s2 * s2;
      const cy = (h - 1) / 2;
      const cx = (w - 1) / 2;
      const g = new Float64Array(h * w);
      let maxG = 0;
      for (let r = 0; r < h; r++) {
        const y = r - cy;
        for (let c = 0; c < w; c++) {
          const x = c - cx;
          const v = Math.exp(-(x * x + y * y) / (2 * s2));
          g[r * w + c] = v;
          if (v > maxG) maxG = v;
        }
      }
      const cutoff = Number.EPSILON * maxG;
      let sumG = 0;
      for (let i = 0; i < g.length; i++) {
        if (g[i]! < cutoff) g[i] = 0;
        sumG += g[i]!;
      }
      const buf = new Float64Array(h * w);
      let meanLog = 0;
      for (let r = 0; r < h; r++) {
        const y = r - cy;
        for (let c = 0; c < w; c++) {
          const x = c - cx;
          const idx = r * w + c;
          const val = (g[idx]! / sumG) * ((x * x + y * y - 2 * s2) / s4);
          buf[idx] = val;
          meanLog += val;
        }
      }
      meanLog /= h * w;
      for (let i = 0; i < buf.length; i++) {
        buf[i] = buf[i]! - meanLog;
      }
      return flatTo2D(buf, h, w);
    }

    case 'motion': {
      const lenRaw = assertImageFiniteNumber('fspecial', 'len', param1 ?? 9);
      const len = Math.max(1, lenRaw);
      const thetaDeg = assertImageFiniteNumber('fspecial', 'theta', param2 ?? 0);
      const phi = (thetaDeg * Math.PI) / 180;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const half = (len - 1) / 2;
      const sx = Math.floor(Math.abs(half * cosP) + 1e-12) + 1;
      const sy = Math.floor(Math.abs(half * sinP) + 1e-12) + 1;
      // Handle len === 1 cleanly -> [[1]]
      if (len <= 1) {
        return [[1]];
      }
      const rows = 2 * sy - 1;
      const cols = 2 * sx - 1;
      const buf = new Float64Array(rows * cols);
      let sum = 0;
      const cx = sx - 1;
      const cy = sy - 1;
      // Line segment endpoints: (-half*cosP, +half*sinP) to (+half*cosP, -half*sinP)
      // (MATLAB image coordinates have +y downward, theta CCW from +x)
      const dx = cosP;
      const dy = -sinP;
      for (let r = 0; r < rows; r++) {
        const py = r - cy;
        for (let c = 0; c < cols; c++) {
          const px = c - cx;
          // Project onto line segment [-half, +half]
          const proj = px * dx + py * dy;
          const t = Math.max(-half, Math.min(half, proj));
          const qx = px - t * dx;
          const qy = py - t * dy;
          const dist = Math.hypot(qx, qy);
          const w = Math.max(0, 1 - dist);
          buf[r * cols + c] = w;
          sum += w;
        }
      }
      if (sum > 0) {
        for (let i = 0; i < buf.length; i++) buf[i] = buf[i]! / sum;
      }
      return flatTo2D(buf, rows, cols);
    }

    case 'prewitt':
      return [
        [1, 1, 1],
        [0, 0, 0],
        [-1, -1, -1],
      ];

    case 'sobel':
      return [
        [1, 2, 1],
        [0, 0, 0],
        [-1, -2, -1],
      ];

    case 'unsharp': {
      const alpha = assertImageFiniteNumber('fspecial', 'alpha', param1 ?? 0.2);
      if (alpha < 0 || alpha > 1) {
        throw new RangeError('fspecial: unsharp alpha must be in [0, 1]');
      }
      const denom = alpha + 1;
      const corner = -alpha / denom;
      const edge = (alpha - 1) / denom;
      const center = (alpha + 5) / denom;
      return [
        [corner, edge, corner],
        [edge, center, edge],
        [corner, edge, corner],
      ];
    }

    default:
      throw new TypeError(`fspecial: unknown filter type "${String(type)}"`);
  }
}

/**
 * Generates predefined 3-D volumetric filter kernels (MATLAB `fspecial3` parity).
 *
 * Supported types: `'average'`, `'ellipsoid'`, `'gaussian'`, `'laplacian'`, `'log'`,
 * `'prewitt'`, and `'sobel'`.
 *
 * @param type - 3-D filter family name
 * @param hsize - Filter size (positive integer or `[d, h, w]`, default `[5, 5, 5]`)
 * @param param - Optional sigma (for `'gaussian'`/`'log'`) or alpha (for `'laplacian'`)
 * @returns 3-D numeric filter kernel
 */
export function fspecial3(
  type: Fspecial3Type,
  hsize?: number | readonly [number, number, number],
  param?: number | readonly [number, number, number]
): Image3D {
  switch (type) {
    case 'average': {
      const dims = normalizeAxisParam('fspecial3', 'hsize', hsize ?? [5, 5, 5], 3);
      const d = assertImagePositiveInt('fspecial3', 'hsize[0]', dims[0]);
      const h = assertImagePositiveInt('fspecial3', 'hsize[1]', dims[1]);
      const w = assertImagePositiveInt('fspecial3', 'hsize[2]', dims[2]);
      const val = 1 / (d * h * w);
      const buf = new Float64Array(d * h * w);
      buf.fill(val);
      return flatTo3D(buf, d, h, w);
    }

    case 'ellipsoid': {
      const dims = normalizeAxisParam('fspecial3', 'hsize', hsize ?? [5, 5, 5], 3);
      const d = assertImagePositiveInt('fspecial3', 'hsize[0]', dims[0]);
      const h = assertImagePositiveInt('fspecial3', 'hsize[1]', dims[1]);
      const w = assertImagePositiveInt('fspecial3', 'hsize[2]', dims[2]);
      const rz = d / 2;
      const ry = h / 2;
      const rx = w / 2;
      const cz = (d - 1) / 2;
      const cy = (h - 1) / 2;
      const cx = (w - 1) / 2;
      const buf = new Float64Array(d * h * w);
      let sum = 0;
      let idx = 0;
      for (let z = 0; z < d; z++) {
        const dz = (z - cz) / rz;
        for (let r = 0; r < h; r++) {
          const dy = (r - cy) / ry;
          for (let c = 0; c < w; c++) {
            const dx = (c - cx) / rx;
            const inside = dz * dz + dy * dy + dx * dx <= 1 ? 1 : 0;
            buf[idx++] = inside;
            sum += inside;
          }
        }
      }
      if (sum > 0) {
        for (let i = 0; i < buf.length; i++) buf[i] = buf[i]! / sum;
      }
      return flatTo3D(buf, d, h, w);
    }

    case 'gaussian': {
      const dims = normalizeAxisParam('fspecial3', 'hsize', hsize ?? [5, 5, 5], 3);
      const d = assertImagePositiveInt('fspecial3', 'hsize[0]', dims[0]);
      const h = assertImagePositiveInt('fspecial3', 'hsize[1]', dims[1]);
      const w = assertImagePositiveInt('fspecial3', 'hsize[2]', dims[2]);
      const defaultSigma = [d / 4, h / 4, w / 4];
      const sigs =
        param !== undefined ? normalizeAxisParam('fspecial3', 'sigma', param, 3) : defaultSigma;
      const sz = assertImgPositiveNumber('fspecial3', 'sigma[0]', sigs[0]);
      const sy = assertImgPositiveNumber('fspecial3', 'sigma[1]', sigs[1]);
      const sx = assertImgPositiveNumber('fspecial3', 'sigma[2]', sigs[2]);
      const cz = (d - 1) / 2;
      const cy = (h - 1) / 2;
      const cx = (w - 1) / 2;
      const buf = new Float64Array(d * h * w);
      let sum = 0;
      let idx = 0;
      for (let z = 0; z < d; z++) {
        const dz = (z - cz) / sz;
        for (let r = 0; r < h; r++) {
          const dy = (r - cy) / sy;
          for (let c = 0; c < w; c++) {
            const dx = (c - cx) / sx;
            const v = Math.exp(-0.5 * (dz * dz + dy * dy + dx * dx));
            buf[idx++] = v;
            sum += v;
          }
        }
      }
      if (sum > 0) {
        for (let i = 0; i < buf.length; i++) buf[i] = buf[i]! / sum;
      }
      return flatTo3D(buf, d, h, w);
    }

    case 'laplacian': {
      // MATLAB fspecial3('laplacian', alpha): 3x3x3 3-D Laplacian; default alpha = 0.2
      const alphaVal =
        typeof hsize === 'number'
          ? assertImageFiniteNumber('fspecial3', 'alpha', hsize)
          : typeof param === 'number'
            ? assertImageFiniteNumber('fspecial3', 'alpha', param)
            : 0.2;
      if (alphaVal < 0 || alphaVal > 1) {
        throw new RangeError('fspecial3: laplacian alpha must be in [0, 1]');
      }
      // 6 face neighbors weight = (1 - alpha) / 6, 12 edge neighbors = alpha / 12, center = -1; scaled by 6/(1+alpha)
      const face = 1 - alphaVal;
      const edge = alphaVal / 2;
      const center = -6;
      const buf = new Float64Array(27);
      for (let z = 0; z < 3; z++) {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const dist = Math.abs(z - 1) + Math.abs(r - 1) + Math.abs(c - 1);
            const idx = (z * 3 + r) * 3 + c;
            if (dist === 0) buf[idx] = center;
            else if (dist === 1) buf[idx] = face;
            else if (dist === 2) buf[idx] = edge;
            else buf[idx] = 0;
          }
        }
      }
      return flatTo3D(buf, 3, 3, 3);
    }

    case 'log': {
      const dims = normalizeAxisParam('fspecial3', 'hsize', hsize ?? [5, 5, 5], 3);
      const d = assertImagePositiveInt('fspecial3', 'hsize[0]', dims[0]);
      const h = assertImagePositiveInt('fspecial3', 'hsize[1]', dims[1]);
      const w = assertImagePositiveInt('fspecial3', 'hsize[2]', dims[2]);
      const sigma = assertImgPositiveNumber(
        'fspecial3',
        'sigma',
        typeof param === 'number' ? param : 0.5
      );
      const s2 = sigma * sigma;
      const s4 = s2 * s2;
      const cz = (d - 1) / 2;
      const cy = (h - 1) / 2;
      const cx = (w - 1) / 2;
      const n = d * h * w;
      const g = new Float64Array(n);
      let sumG = 0;
      let idx = 0;
      for (let z = 0; z < d; z++) {
        const dz = z - cz;
        for (let r = 0; r < h; r++) {
          const dy = r - cy;
          for (let c = 0; c < w; c++) {
            const dx = c - cx;
            const v = Math.exp(-(dx * dx + dy * dy + dz * dz) / (2 * s2));
            g[idx++] = v;
            sumG += v;
          }
        }
      }
      const buf = new Float64Array(n);
      let mean = 0;
      idx = 0;
      for (let z = 0; z < d; z++) {
        const dz = z - cz;
        for (let r = 0; r < h; r++) {
          const dy = r - cy;
          for (let c = 0; c < w; c++) {
            const dx = c - cx;
            const val = (g[idx]! / sumG) * ((dx * dx + dy * dy + dz * dz - 3 * s2) / s4);
            buf[idx++] = val;
            mean += val;
          }
        }
      }
      mean /= n;
      for (let i = 0; i < n; i++) buf[i] = buf[i]! - mean;
      return flatTo3D(buf, d, h, w);
    }

    case 'prewitt': {
      // 3x3x3 Prewitt along first axis: slice 0 = +1, slice 1 = 0, slice 2 = -1
      const buf = new Float64Array(27);
      for (let i = 0; i < 9; i++) buf[i] = 1;
      for (let i = 18; i < 27; i++) buf[i] = -1;
      return flatTo3D(buf, 3, 3, 3);
    }

    case 'sobel': {
      // 3x3x3 Sobel along first axis: outer product of [1, 0, -1], [1, 2, 1], [1, 2, 1]
      const w1 = [1, 2, 1];
      const d1 = [1, 0, -1];
      const buf = new Float64Array(27);
      let idx = 0;
      for (let z = 0; z < 3; z++) {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            buf[idx++] = d1[z]! * w1[r]! * w1[c]!;
          }
        }
      }
      return flatTo3D(buf, 3, 3, 3);
    }

    default:
      throw new TypeError(`fspecial3: unknown filter type "${String(type)}"`);
  }
}
