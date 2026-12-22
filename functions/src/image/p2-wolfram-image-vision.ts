/**
 * Computer-vision, alignment, feature extraction, optical flow, and
 * segmentation Wolfram `Image*` operations (`#1672` / FN-IMG-1-p2 — 15 rows):
 *
 * `ImageAlign`, `ImageCases`, `ImageContents`, `ImageCorners`,
 * `ImageCorrespondingPoints`, `ImageDisplacements`, `ImageFeatureTrack`,
 * `ImageForestingComponents`, `ImageIdentify`, `ImageKeypoints`, `ImageLines`,
 * `ImageMesh`, `ImageSegmentationComponents`, `ImageSegmentationFilter`,
 * `ImageStitch`.
 *
 * @packageDocumentation
 */
import {
  assemblePlanes,
  bufferTo2D,
  extractGray2D,
  extractPlanes,
  gaussianKernel1d,
  toNdBuffer,
  type Image2DInput,
  type ImageObject,
} from './p2-nd-core.js';
import { correlate1dBuffer } from './p2-ndimage-filters.js';
import { canny, convolve2DPlain } from './p2-mathcad-matlab.js';
import { ArrayComponents, FindThreshold } from './p2-wolfram-filters.js';
import { samplePlane2D } from './p2-wolfram-image-core.js';

/** Options for {@link ImageAlign}. */
export interface ImageAlignOptions {
  /** Maximum translational search shift in pixels per axis (default `min(16, floor(min(h, w) / 2))`). */
  maxShift?: number;
  /** Fill value for exposed border pixels after shifting (default `0`). */
  background?: number;
}

/** Result of {@link ImageAlign}. */
export interface ImageAlignResult {
  /** Image aligned onto the reference coordinate grid. */
  aligned: number[][] | number[][][] | ImageObject;
  /** Estimated shift `[deltaRow, deltaCol]` applied to align `img` to `ref`. */
  shift: [number, number];
  /** Peak zero-mean normalized cross-correlation score in `[-1, 1]`. */
  correlation: number;
}

/** Options for {@link ImageCorners}. */
export interface ImageCornersOptions {
  /** Harris corner sensitivity constant `k` (default `0.04`). */
  k?: number;
  /** Gaussian smoothing scale for the structure tensor (default `1.0`). */
  sigma?: number;
  /** Relative threshold as a fraction of maximum Harris response (default `0.05`). */
  threshold?: number;
  /** Maximum number of corners to return (default `100`). */
  maxCorners?: number;
}

/** Options for {@link ImageCorrespondingPoints}. */
export interface ImageCorrespondingPointsOptions {
  /** Half-width of ZNCC comparison patch (default `3`). */
  patchRadius?: number;
  /** Minimum ZNCC similarity score to accept a match (default `0.6`). */
  minCorrelation?: number;
  /** Maximum number of matched pairs to return (default `50`). */
  maxMatches?: number;
}

/** Result of {@link ImageCorrespondingPoints}. */
export interface ImageCorrespondingPointsResult {
  /** Matched `[row, col]` coordinates in `img1`. */
  points1: [number, number][];
  /** Matched `[row, col]` coordinates in `img2`. */
  points2: [number, number][];
  /** ZNCC similarity scores for each pair. */
  scores: number[];
}

/** Options for {@link ImageDisplacements} (Horn–Schunck dense optical flow). */
export interface ImageDisplacementsOptions {
  /** Smoothness regularization weight `α` (default `1.0`). */
  alpha?: number;
  /** Number of Gauss–Seidel/Jacobi iterations (default `40`). */
  iterations?: number;
}

/** Options for {@link ImageFeatureTrack} (Lucas–Kanade point tracking). */
export interface ImageFeatureTrackOptions {
  /** Half-width of local Lucas–Kanade window (default `3`). */
  windowRadius?: number;
  /** Iterations per frame transition (default `10`). */
  iterations?: number;
}

/** Options for {@link ImageForestingComponents}. */
export interface ImageForestingOptions {
  /** Include diagonal 8-neighbors (default `true`). */
  cornerNeighbors?: boolean;
  /** Automatic seed grid stride when `seeds` is omitted (default `max(2, floor(min(h, w) / 3))`). */
  seedStride?: number;
}

/** Options for {@link ImageKeypoints}. */
export interface ImageKeypointsOptions {
  /** Base Gaussian scale `σ₀` (default `1.0`). */
  sigma?: number;
  /** Number of scale intervals (default `3`). */
  scales?: number;
  /** Relative DoG response threshold (default `0.1`). */
  threshold?: number;
  /** Maximum keypoints returned (default `50`). */
  maxKeypoints?: number;
}

/** Scale-space keypoint descriptor returned by {@link ImageKeypoints}. */
export interface ImageKeypoint {
  /** `[row, col]` pixel coordinates. */
  position: [number, number];
  /** Detection scale `σ`. */
  scale: number;
  /** Dominant local gradient orientation in `(-π, π]`. */
  orientation: number;
  /** Absolute Difference-of-Gaussians response magnitude. */
  response: number;
  /** Normalized 8-bin local orientation histogram descriptor. */
  descriptor: number[];
}

/** Options for {@link ImageLines} (Hough line detector). */
export interface ImageLinesOptions {
  /** Minimum accumulator votes as a fraction of the strongest peak (default `0.5`). */
  threshold?: number;
  /** Angular resolution in degrees (default `1`). */
  angleStep?: number;
  /** Maximum number of lines to return (default `10`). */
  maxLines?: number;
}

/** Region descriptor returned by {@link ImageCases} and {@link ImageContents}. */
export interface ImageRegionCase {
  /** Connected-component label `>= 1`. */
  label: number;
  /** Heuristic shape/region class (`'blob'`, `'line'`, `'square'`, `'region'`). */
  category: string;
  /** Bounding box `[minRow, minCol, maxRow, maxCol]`. */
  boundingBox: [number, number, number, number];
  /** `[row, col]` geometric centroid. */
  centroid: [number, number];
  /** Pixel area. */
  area: number;
  /** Mean pixel intensity within the region. */
  meanIntensity: number;
}

/** Options for {@link ImageCases}, {@link ImageContents}, and {@link ImageMesh}. */
export interface ImageRegionOptions {
  /** Intensity threshold separating foreground from background (auto-Otsu if omitted). */
  threshold?: number;
  /** Minimum region area in pixels (default `1`). */
  minArea?: number;
}

/** Result of {@link ImageIdentify}. */
export interface ImageIdentifyResult {
  /** Top predicted structural class label. */
  label: string;
  /** Confidence score in `[0, 1]`. */
  confidence: number;
  /** Ranked class probabilities summing to `1`. */
  probabilities: Record<string, number>;
}

/** 2-D triangle mesh returned by {@link ImageMesh}. */
export interface ImageMeshResult {
  /** Mesh vertex coordinates `[x, y]` (`[col, row]`). */
  vertices: [number, number][];
  /** 0-based triangle vertex index triples `[i, j, k]`. */
  triangles: [number, number, number][];
}

/** Options for {@link ImageSegmentationComponents}. */
export interface ImageSegmentationOptions {
  /** Number of intensity quantization clusters (default `3`). */
  levels?: number;
  /** Minimum region pixel count before merging into an adjacent component (default `1`). */
  minSize?: number;
}

/** Options for {@link ImageSegmentationFilter} (bilateral edge-preserving filter). */
export interface ImageSegmentationFilterOptions {
  /** Spatial Gaussian radius `σ_s` (default `2.0`). */
  spatialSigma?: number;
  /** Range/intensity Gaussian width `σ_r` (default `0.2` for `[0, 1]` images, else `0.2 * range`). */
  rangeSigma?: number;
  /** Filter window half-width (default `max(1, ceil(2 * spatialSigma))`). */
  radius?: number;
}

/** Options for {@link ImageStitch}. */
export interface ImageStitchOptions {
  /** Maximum overlap translation search radius (default `min(24, floor(min(h, w) / 2))`). */
  maxShift?: number;
  /** Background fill value outside all stitched frames (default `0`). */
  background?: number;
}

// ===========================================================================
// Row 56: ImageAlign
// ===========================================================================

function znccOverlap(ref: number[][], img: number[][], dr: number, dc: number): number {
  const h = ref.length;
  const w = ref[0].length;
  const r0 = Math.max(0, dr);
  const r1 = Math.min(h, img.length + dr);
  const c0 = Math.max(0, dc);
  const c1 = Math.min(w, img[0].length + dc);
  const count = (r1 - r0) * (c1 - c0);
  if (count < 4) return -Infinity;
  let m1 = 0;
  let m2 = 0;
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      m1 += ref[r][c];
      m2 += img[r - dr][c - dc];
    }
  }
  m1 /= count;
  m2 /= count;
  let num = 0;
  let d1 = 0;
  let d2 = 0;
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      const a = ref[r][c] - m1;
      const b = img[r - dr][c - dc] - m2;
      num += a * b;
      d1 += a * a;
      d2 += b * b;
    }
  }
  const denom = Math.sqrt(d1 * d2);
  return denom > 1e-12 ? num / denom : 0;
}

/**
 * Align `img` onto `ref` by maximizing normalized cross-correlation over
 * translational shifts (`Wolfram: ImageAlign`).
 *
 * @param ref - Reference target image.
 * @param img - Moving image to align.
 * @param opts - Optional `{ maxShift, background }`.
 */
export function ImageAlign(
  ref: Image2DInput,
  img: Image2DInput,
  opts?: ImageAlignOptions
): ImageAlignResult {
  const gRef = extractGray2D('ImageAlign', ref);
  const pImg = extractPlanes('ImageAlign', img);
  const gImg = extractGray2D('ImageAlign', img);
  const h = gRef.length;
  const w = gRef[0].length;
  const maxShift = opts?.maxShift ?? Math.min(16, Math.floor(Math.min(h, w) / 2));
  const bg = opts?.background ?? 0;

  let bestDr = 0;
  let bestDc = 0;
  let bestCorr = -Infinity;
  for (let dr = -maxShift; dr <= maxShift; dr++) {
    for (let dc = -maxShift; dc <= maxShift; dc++) {
      const score = znccOverlap(gRef, gImg, dr, dc);
      if (score > bestCorr) {
        bestCorr = score;
        bestDr = dr;
        bestDc = dc;
      }
    }
  }

  const alignedPlanes = pImg.planes.map((plane) => {
    const out: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(bg));
    for (let r = 0; r < h; r++) {
      const sr = r - bestDr;
      if (sr < 0 || sr >= pImg.height) continue;
      for (let c = 0; c < w; c++) {
        const sc = c - bestDc;
        if (sc < 0 || sc >= pImg.width) continue;
        out[r][c] = plane[sr][sc];
      }
    }
    return out;
  });

  return {
    aligned: assemblePlanes(alignedPlanes, pImg.wasImage, pImg.colorSpace),
    shift: [bestDr, bestDc],
    correlation: Number.isFinite(bestCorr) ? bestCorr : 0,
  };
}

// ===========================================================================
// Row 64 & 65: ImageCorners, ImageCorrespondingPoints
// ===========================================================================

/**
 * Detect corners via the Harris structure-tensor corner response
 * (`Wolfram: ImageCorners`).
 *
 * Returns `[row, col]` corner coordinates ordered by descending corner strength.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ k, sigma, threshold, maxCorners }`.
 */
export function ImageCorners(img: Image2DInput, opts?: ImageCornersOptions): [number, number][] {
  const g = extractGray2D('ImageCorners', img);
  const h = g.length;
  const w = g[0].length;
  const k = opts?.k ?? 0.04;
  const sigma = opts?.sigma ?? 1.0;
  const relThresh = opts?.threshold ?? 0.05;
  const maxCorners = opts?.maxCorners ?? 100;
  if (sigma <= 0 || !Number.isFinite(sigma)) {
    throw new RangeError('ImageCorners: sigma must be finite and > 0');
  }

  const sobelX = [
    [1, 0, -1],
    [2, 0, -2],
    [1, 0, -1],
  ];
  const sobelY = [
    [1, 2, 1],
    [0, 0, 0],
    [-1, -2, -1],
  ];
  const ix = convolve2DPlain(g, sobelX, 'reflect', 0);
  const iy = convolve2DPlain(g, sobelY, 'reflect', 0);
  const ixx = ix.map((row, r) => row.map((v, c) => v * ix[r][c]));
  const iyy = iy.map((row, r) => row.map((v, c) => v * iy[r][c]));
  const ixy = ix.map((row, r) => row.map((v, c) => v * iy[r][c]));

  const rad = Math.max(1, Math.floor(3 * sigma + 0.5));
  const gk = gaussianKernel1d(sigma, 0, rad);
  const smooth2D = (m: number[][]): number[][] => {
    const b = toNdBuffer('ImageCorners', m);
    const s1 = correlate1dBuffer(b, gk, 0, 'reflect', 0, 0);
    const s2 = correlate1dBuffer(s1, gk, 1, 'reflect', 0, 0);
    return bufferTo2D(s2);
  };
  const sxx = smooth2D(ixx);
  const syy = smooth2D(iyy);
  const sxy = smooth2D(ixy);

  const resp: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  let maxResp = 0;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const det = sxx[r][c] * syy[r][c] - sxy[r][c] * sxy[r][c];
      const tr = sxx[r][c] + syy[r][c];
      const R = det - k * tr * tr;
      resp[r][c] = R;
      if (R > maxResp) maxResp = R;
    }
  }
  if (maxResp <= 0) return [];
  const cutoff = relThresh * maxResp;

  const candidates: { r: number; c: number; val: number }[] = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const val = resp[r][c];
      if (val < cutoff) continue;
      let isPeak = true;
      for (let dr = -1; dr <= 1 && isPeak; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w && resp[nr][nc] > val) {
            isPeak = false;
            break;
          }
        }
      }
      if (isPeak) candidates.push({ r, c, val });
    }
  }
  candidates.sort((a, b) => b.val - a.val || a.r - b.r || a.c - b.c);
  return candidates.slice(0, maxCorners).map((p) => [p.r, p.c]);
}

function patchZNCC(
  g1: number[][],
  r1: number,
  c1: number,
  g2: number[][],
  r2: number,
  c2: number,
  rad: number
): number {
  const h1 = g1.length;
  const w1 = g1[0].length;
  const h2 = g2.length;
  const w2 = g2[0].length;
  const vals1: number[] = [];
  const vals2: number[] = [];
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dc = -rad; dc <= rad; dc++) {
      const rr1 = Math.max(0, Math.min(h1 - 1, r1 + dr));
      const cc1 = Math.max(0, Math.min(w1 - 1, c1 + dc));
      const rr2 = Math.max(0, Math.min(h2 - 1, r2 + dr));
      const cc2 = Math.max(0, Math.min(w2 - 1, c2 + dc));
      vals1.push(g1[rr1][cc1]);
      vals2.push(g2[rr2][cc2]);
    }
  }
  const n = vals1.length;
  let m1 = 0;
  let m2 = 0;
  for (let i = 0; i < n; i++) {
    m1 += vals1[i];
    m2 += vals2[i];
  }
  m1 /= n;
  m2 /= n;
  let num = 0;
  let d1 = 0;
  let d2 = 0;
  for (let i = 0; i < n; i++) {
    const a = vals1[i] - m1;
    const b = vals2[i] - m2;
    num += a * b;
    d1 += a * a;
    d2 += b * b;
  }
  const denom = Math.sqrt(d1 * d2);
  return denom > 1e-12 ? num / denom : 0;
}

/**
 * Find corresponding feature points between two images via Harris corners and
 * mutual-best ZNCC patch matching (`Wolfram: ImageCorrespondingPoints`).
 *
 * @param img1 - First image.
 * @param img2 - Second image.
 * @param opts - Optional `{ patchRadius, minCorrelation, maxMatches }`.
 */
export function ImageCorrespondingPoints(
  img1: Image2DInput,
  img2: Image2DInput,
  opts?: ImageCorrespondingPointsOptions
): ImageCorrespondingPointsResult {
  const g1 = extractGray2D('ImageCorrespondingPoints', img1);
  const g2 = extractGray2D('ImageCorrespondingPoints', img2);
  const rad = opts?.patchRadius ?? 3;
  const minCorr = opts?.minCorrelation ?? 0.6;
  const maxMatches = opts?.maxMatches ?? 50;

  const pts1 = ImageCorners(g1, { maxCorners: 80 });
  const pts2 = ImageCorners(g2, { maxCorners: 80 });
  if (pts1.length === 0 || pts2.length === 0) {
    return { points1: [], points2: [], scores: [] };
  }

  const sim: number[][] = Array.from({ length: pts1.length }, (_, i) =>
    Array.from({ length: pts2.length }, (_, j) =>
      patchZNCC(g1, pts1[i][0], pts1[i][1], g2, pts2[j][0], pts2[j][1], rad)
    )
  );
  const bestFor1 = sim.map((row) => {
    let bj = 0;
    for (let j = 1; j < row.length; j++) if (row[j] > row[bj]) bj = j;
    return bj;
  });
  const bestFor2 = Array.from({ length: pts2.length }, (_, j) => {
    let bi = 0;
    for (let i = 1; i < pts1.length; i++) if (sim[i][j] > sim[bi][j]) bi = i;
    return bi;
  });

  const pairs: { i: number; j: number; score: number }[] = [];
  for (let i = 0; i < pts1.length; i++) {
    const j = bestFor1[i];
    if (bestFor2[j] === i && sim[i][j] >= minCorr) {
      pairs.push({ i, j, score: sim[i][j] });
    }
  }
  pairs.sort((a, b) => b.score - a.score);
  const top = pairs.slice(0, maxMatches);
  return {
    points1: top.map((p) => pts1[p.i]),
    points2: top.map((p) => pts2[p.j]),
    scores: top.map((p) => p.score),
  };
}

// ===========================================================================
// Row 68 & 71: ImageDisplacements, ImageFeatureTrack
// ===========================================================================

/**
 * Dense optical flow displacement field `[height][width][2]` (`[dx, dy]`) via
 * Horn–Schunck variational optimization (`Wolfram: ImageDisplacements`).
 *
 * @param img1 - First frame.
 * @param img2 - Second frame (same dimensions as `img1`).
 * @param opts - Optional `{ alpha, iterations }`.
 */
export function ImageDisplacements(
  img1: Image2DInput,
  img2: Image2DInput,
  opts?: ImageDisplacementsOptions
): [number, number][][] {
  const g1 = extractGray2D('ImageDisplacements', img1);
  const g2 = extractGray2D('ImageDisplacements', img2);
  const h = g1.length;
  const w = g1[0].length;
  if (g2.length !== h || g2[0].length !== w) {
    throw new RangeError('ImageDisplacements: frames must have identical dimensions');
  }
  const alpha = opts?.alpha ?? 1.0;
  const iterations = opts?.iterations ?? 40;
  if (!(alpha > 0) || !Number.isFinite(alpha) || !Number.isInteger(iterations) || iterations < 1) {
    throw new RangeError('ImageDisplacements: invalid alpha or iterations');
  }

  const ix: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  const iy: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  const it: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));

  for (let r = 0; r < h; r++) {
    const rp = Math.min(h - 1, r + 1);
    for (let c = 0; c < w; c++) {
      const cp = Math.min(w - 1, c + 1);
      ix[r][c] =
        0.25 *
        (g1[r][cp] -
          g1[r][c] +
          g1[rp][cp] -
          g1[rp][c] +
          g2[r][cp] -
          g2[r][c] +
          g2[rp][cp] -
          g2[rp][c]);
      iy[r][c] =
        0.25 *
        (g1[rp][c] -
          g1[r][c] +
          g1[rp][cp] -
          g1[r][cp] +
          g2[rp][c] -
          g2[r][c] +
          g2[rp][cp] -
          g2[r][cp]);
      it[r][c] =
        0.25 *
        (g2[r][c] -
          g1[r][c] +
          g2[r][cp] -
          g1[r][cp] +
          g2[rp][c] -
          g1[rp][c] +
          g2[rp][cp] -
          g1[rp][cp]);
    }
  }

  let u: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  let v: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  const alpha2 = alpha * alpha;

  for (let iter = 0; iter < iterations; iter++) {
    const nextU: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    const nextV: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let r = 0; r < h; r++) {
      const rm = Math.max(0, r - 1);
      const rp = Math.min(h - 1, r + 1);
      for (let c = 0; c < w; c++) {
        const cm = Math.max(0, c - 1);
        const cp = Math.min(w - 1, c + 1);
        const uBar = 0.25 * (u[rm][c] + u[rp][c] + u[r][cm] + u[r][cp]);
        const vBar = 0.25 * (v[rm][c] + v[rp][c] + v[r][cm] + v[r][cp]);
        const fx = ix[r][c];
        const fy = iy[r][c];
        const ft = it[r][c];
        const factor = (fx * uBar + fy * vBar + ft) / (alpha2 + fx * fx + fy * fy);
        nextU[r][c] = uBar - fx * factor;
        nextV[r][c] = vBar - fy * factor;
      }
    }
    u = nextU;
    v = nextV;
  }

  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c): [number, number] => [u[r][c], v[r][c]])
  );
}

/**
 * Track 2-D point features across a sequence of image frames via iterative
 * Lucas–Kanade optical flow (`Wolfram: ImageFeatureTrack`).
 *
 * Returns a `[frames.length][numPoints][2]` array of tracked `[row, col]` coordinates.
 *
 * @param frames - Sequence of 2-D image frames (at least 1 frame).
 * @param points - Optional initial `[row, col]` points (detected via `ImageCorners` if omitted).
 * @param opts - Optional `{ windowRadius, iterations }`.
 */
export function ImageFeatureTrack(
  frames: readonly Image2DInput[],
  points?: readonly (readonly [number, number])[],
  opts?: ImageFeatureTrackOptions
): [number, number][][] {
  if (!Array.isArray(frames) || frames.length === 0) {
    throw new RangeError('ImageFeatureTrack: frames must be a non-empty array');
  }
  const grays = frames.map((f) => extractGray2D('ImageFeatureTrack', f));
  const h = grays[0].length;
  const w = grays[0][0].length;
  for (let k = 1; k < grays.length; k++) {
    if (grays[k].length !== h || grays[k][0].length !== w) {
      throw new RangeError('ImageFeatureTrack: all frames must have identical dimensions');
    }
  }
  const rad = opts?.windowRadius ?? 3;
  const iterations = opts?.iterations ?? 10;
  const initPts: [number, number][] =
    points !== undefined
      ? points.map(([r, c]) => [r, c])
      : ImageCorners(grays[0], { maxCorners: 25 });

  const tracks: [number, number][][] = [initPts.map(([r, c]) => [r, c])];

  for (let f = 0; f + 1 < grays.length; f++) {
    const g1 = grays[f];
    const g2 = grays[f + 1];
    const prevPts = tracks[f];
    const nextPts: [number, number][] = prevPts.map(([r0, c0]): [number, number] => {
      let nr = r0;
      let nc = c0;
      for (let iter = 0; iter < iterations; iter++) {
        let sxx = 0;
        let syy = 0;
        let sxy = 0;
        let bx = 0;
        let by = 0;
        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            const pr = r0 + dr;
            const pc = c0 + dc;
            const i1 = samplePlane2D(g1, pr, pc, 'Bilinear', null);
            const i2 = samplePlane2D(g2, nr + dr, nc + dc, 'Bilinear', null);
            const gx =
              0.5 *
              (samplePlane2D(g1, pr, pc + 1, 'Bilinear', null) -
                samplePlane2D(g1, pr, pc - 1, 'Bilinear', null));
            const gy =
              0.5 *
              (samplePlane2D(g1, pr + 1, pc, 'Bilinear', null) -
                samplePlane2D(g1, pr - 1, pc, 'Bilinear', null));
            const dt = i2 - i1;
            sxx += gx * gx;
            syy += gy * gy;
            sxy += gx * gy;
            bx -= gx * dt;
            by -= gy * dt;
          }
        }
        const det = sxx * syy - sxy * sxy;
        if (Math.abs(det) < 1e-10) break;
        const dcStep = (syy * bx - sxy * by) / det;
        const drStep = (-sxy * bx + sxx * by) / det;
        nc += Math.max(-2, Math.min(2, dcStep));
        nr += Math.max(-2, Math.min(2, drStep));
        if (Math.hypot(dcStep, drStep) < 1e-4) break;
      }
      return [Math.max(0, Math.min(h - 1, nr)), Math.max(0, Math.min(w - 1, nc))];
    });
    tracks.push(nextPts);
  }
  return tracks;
}

// ===========================================================================
// Row 73: ImageForestingComponents (IFT shortest-path segmentation)
// ===========================================================================

interface IftHeapNode {
  cost: number;
  idx: number;
}

function iftPush(heap: IftHeapNode[], node: IftHeapNode): void {
  heap.push(node);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p].cost <= node.cost) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = node;
}

function iftPop(heap: IftHeapNode[]): IftHeapNode {
  const top = heap[0];
  const last = heap.pop()!;
  if (heap.length > 0) {
    let i = 0;
    const len = heap.length;
    while (true) {
      const l = 2 * i + 1;
      const r = l + 1;
      let sm = i;
      if (l < len && heap[l].cost < last.cost) sm = l;
      const ref = sm === i ? last : heap[sm];
      if (r < len && heap[r].cost < ref.cost) sm = r;
      if (sm === i) break;
      heap[i] = heap[sm];
      i = sm;
    }
    heap[i] = last;
  }
  return top;
}

/**
 * Image Foresting Transform (IFT) pixel-graph segmentation
 * (`Wolfram: ImageForestingComponents`).
 *
 * Computes a minimum-cost spanning forest from explicit `[row, col]` seeds
 * (or evenly spaced automatic seeds) under the max-arc intensity-difference
 * path cost, assigning every pixel a positive component label `1..K`.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param seeds - Optional list of `[row, col]` seed positions.
 * @param opts - Optional `{ cornerNeighbors, seedStride }`.
 */
export function ImageForestingComponents(
  img: Image2DInput,
  seeds?: readonly (readonly [number, number])[],
  opts?: ImageForestingOptions
): number[][] {
  const p = extractPlanes('ImageForestingComponents', img);
  const { planes, height: h, width: w, channels } = p;
  const corner = opts?.cornerNeighbors ?? true;
  const total = h * w;
  const dr = corner ? [-1, -1, -1, 0, 0, 1, 1, 1] : [-1, 0, 0, 1];
  const dc = corner ? [-1, 0, 1, -1, 1, -1, 0, 1] : [0, -1, 1, 0];

  const cost = new Float64Array(total).fill(Infinity);
  const labels = new Int32Array(total);
  const heap: IftHeapNode[] = [];

  if (seeds !== undefined && seeds.length > 0) {
    for (let i = 0; i < seeds.length; i++) {
      const [sr, sc] = seeds[i];
      if (
        !Number.isInteger(sr) ||
        !Number.isInteger(sc) ||
        sr < 0 ||
        sr >= h ||
        sc < 0 ||
        sc >= w
      ) {
        throw new RangeError('ImageForestingComponents: seed coordinates out of bounds');
      }
      const idx = sr * w + sc;
      cost[idx] = 0;
      labels[idx] = i + 1;
      iftPush(heap, { cost: 0, idx });
    }
  } else {
    const stride = opts?.seedStride ?? Math.max(2, Math.floor(Math.min(h, w) / 3));
    let lbl = 1;
    for (let r = Math.floor(stride / 2); r < h; r += stride) {
      for (let c = Math.floor(stride / 2); c < w; c += stride) {
        const idx = r * w + c;
        cost[idx] = 0;
        labels[idx] = lbl++;
        iftPush(heap, { cost: 0, idx });
      }
    }
    if (heap.length === 0) {
      cost[0] = 0;
      labels[0] = 1;
      iftPush(heap, { cost: 0, idx: 0 });
    }
  }

  while (heap.length > 0) {
    const cur = iftPop(heap);
    if (cur.cost > cost[cur.idx]) continue;
    const r = Math.floor(cur.idx / w);
    const c = cur.idx - r * w;
    for (let d = 0; d < dr.length; d++) {
      const nr = r + dr[d];
      const nc = c + dc[d];
      if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
      let diff2 = 0;
      for (let ch = 0; ch < channels; ch++) {
        const delta = planes[ch][r][c] - planes[ch][nr][nc];
        diff2 += delta * delta;
      }
      const edgeCost = Math.sqrt(diff2);
      const cand = Math.max(cur.cost, edgeCost);
      const nIdx = nr * w + nc;
      if (cand < cost[nIdx]) {
        cost[nIdx] = cand;
        labels[nIdx] = labels[cur.idx];
        iftPush(heap, { cost: cand, idx: nIdx });
      }
    }
  }

  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => labels[r * w + c])
  );
}

// ===========================================================================
// Rows 76, 77: ImageKeypoints, ImageLines
// ===========================================================================

/**
 * Scale-space Difference-of-Gaussians keypoint and local gradient descriptor
 * extraction (`Wolfram: ImageKeypoints`).
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ sigma, scales, threshold, maxKeypoints }`.
 */
export function ImageKeypoints(img: Image2DInput, opts?: ImageKeypointsOptions): ImageKeypoint[] {
  const g = extractGray2D('ImageKeypoints', img);
  const h = g.length;
  const w = g[0].length;
  const baseSigma = opts?.sigma ?? 1.0;
  const nScales = opts?.scales ?? 3;
  const relThresh = opts?.threshold ?? 0.1;
  const maxKp = opts?.maxKeypoints ?? 50;
  if (!(baseSigma > 0) || !Number.isInteger(nScales) || nScales < 2) {
    throw new RangeError('ImageKeypoints: sigma must be > 0 and scales >= 2');
  }

  const kFactor = 2 ** (1 / nScales);
  const gaussians: number[][][] = [];
  const sigmas: number[] = [];
  const buf = toNdBuffer('ImageKeypoints', g);
  for (let s = 0; s <= nScales + 1; s++) {
    const sig = baseSigma * kFactor ** s;
    sigmas.push(sig);
    const rad = Math.max(1, Math.floor(3 * sig + 0.5));
    const gk = gaussianKernel1d(sig, 0, rad);
    const s1 = correlate1dBuffer(buf, gk, 0, 'reflect', 0, 0);
    const s2 = correlate1dBuffer(s1, gk, 1, 'reflect', 0, 0);
    gaussians.push(bufferTo2D(s2));
  }

  const dogs: number[][][] = [];
  let maxAbs = 0;
  for (let s = 0; s < gaussians.length - 1; s++) {
    const dog = gaussians[s + 1].map((row, r) =>
      row.map((v, c) => {
        const d = v - gaussians[s][r][c];
        if (Math.abs(d) > maxAbs) maxAbs = Math.abs(d);
        return d;
      })
    );
    dogs.push(dog);
  }
  if (maxAbs <= 1e-12) return [];
  const cutoff = relThresh * maxAbs;

  const kps: ImageKeypoint[] = [];
  for (let s = 1; s < dogs.length - 1; s++) {
    const cur = dogs[s];
    const prev = dogs[s - 1];
    const next = dogs[s + 1];
    const smooth = gaussians[s];
    for (let r = 1; r < h - 1; r++) {
      for (let c = 1; c < w - 1; c++) {
        const val = cur[r][c];
        const absVal = Math.abs(val);
        if (absVal < cutoff) continue;
        let isExtremum = true;
        const isMax = val > 0;
        for (let ds = -1; ds <= 1 && isExtremum; ds++) {
          const layer = ds === -1 ? prev : ds === 0 ? cur : next;
          for (let dr = -1; dr <= 1 && isExtremum; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (ds === 0 && dr === 0 && dc === 0) continue;
              const nv = layer[r + dr][c + dc];
              if (isMax ? nv > val : nv < val) {
                isExtremum = false;
                break;
              }
            }
          }
        }
        if (!isExtremum) continue;

        // 8-bin gradient orientation histogram around (r, c)
        const hist = new Array<number>(8).fill(0);
        for (let dr = -2; dr <= 2; dr++) {
          const rr = Math.max(1, Math.min(h - 2, r + dr));
          for (let dc = -2; dc <= 2; dc++) {
            const cc = Math.max(1, Math.min(w - 2, c + dc));
            const gx = 0.5 * (smooth[rr][cc + 1] - smooth[rr][cc - 1]);
            const gy = 0.5 * (smooth[rr + 1][cc] - smooth[rr - 1][cc]);
            const mag = Math.hypot(gx, gy);
            let ang = Math.atan2(gy, gx);
            if (ang < 0) ang += 2 * Math.PI;
            const bin = Math.min(7, Math.floor((ang / (2 * Math.PI)) * 8));
            hist[bin] += mag;
          }
        }
        let bestBin = 0;
        let norm = 0;
        for (let b = 0; b < 8; b++) {
          if (hist[b] > hist[bestBin]) bestBin = b;
          norm += hist[b] * hist[b];
        }
        const invNorm = norm > 0 ? 1 / Math.sqrt(norm) : 0;
        const orientation = -Math.PI + ((bestBin + 0.5) / 8) * 2 * Math.PI;
        kps.push({
          position: [r, c],
          scale: sigmas[s],
          orientation,
          response: absVal,
          descriptor: hist.map((v) => v * invNorm),
        });
      }
    }
  }
  kps.sort((a, b) => b.response - a.response);
  return kps.slice(0, maxKp);
}

/**
 * Detect straight line segments via the standard Hough transform
 * (`Wolfram: ImageLines`).
 *
 * Returns line endpoints `[[x1, y1], [x2, y2]]` clipped to the image boundary,
 * ordered by Hough accumulator vote strength.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ threshold, angleStep, maxLines }`.
 */
export function ImageLines(
  img: Image2DInput,
  opts?: ImageLinesOptions
): [[number, number], [number, number]][] {
  const g = extractGray2D('ImageLines', img);
  const h = g.length;
  const w = g[0].length;
  const relThresh = opts?.threshold ?? 0.5;
  const angleStep = opts?.angleStep ?? 1;
  const maxLines = opts?.maxLines ?? 10;

  // Use binary pixels directly if already binary, otherwise extract Canny edges
  let isBin = true;
  for (let r = 0; r < h && isBin; r++) {
    for (let c = 0; c < w; c++) {
      if (g[r][c] !== 0 && g[r][c] !== 1) {
        isBin = false;
        break;
      }
    }
  }
  const edgeMap = isBin ? g : canny(g, 1.0);

  const numThetas = Math.max(1, Math.round(180 / angleStep));
  const maxRho = Math.ceil(Math.hypot(h, w));
  const numRhos = 2 * maxRho + 1;
  const cosT = new Float64Array(numThetas);
  const sinT = new Float64Array(numThetas);
  for (let t = 0; t < numThetas; t++) {
    const rad = (t * Math.PI) / numThetas;
    cosT[t] = Math.cos(rad);
    sinT[t] = Math.sin(rad);
  }

  const acc = new Int32Array(numRhos * numThetas);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (edgeMap[r][c] <= 0) continue;
      for (let t = 0; t < numThetas; t++) {
        const rho = Math.round(c * cosT[t] + r * sinT[t]) + maxRho;
        if (rho >= 0 && rho < numRhos) acc[rho * numThetas + t]++;
      }
    }
  }

  let maxVotes = 0;
  for (let i = 0; i < acc.length; i++) if (acc[i] > maxVotes) maxVotes = acc[i];
  if (maxVotes < 2) return [];
  const minVotes = Math.max(2, Math.floor(relThresh * maxVotes));

  const peaks: { rho: number; thetaIdx: number; votes: number }[] = [];
  for (let ri = 0; ri < numRhos; ri++) {
    for (let ti = 0; ti < numThetas; ti++) {
      const v = acc[ri * numThetas + ti];
      if (v < minVotes) continue;
      let isPeak = true;
      for (let dr = -2; dr <= 2 && isPeak; dr++) {
        const nr = ri + dr;
        if (nr < 0 || nr >= numRhos) continue;
        for (let dt = -2; dt <= 2; dt++) {
          if (dr === 0 && dt === 0) continue;
          const nt = (ti + dt + numThetas) % numThetas;
          if (acc[nr * numThetas + nt] > v) {
            isPeak = false;
            break;
          }
        }
      }
      if (isPeak) peaks.push({ rho: ri - maxRho, thetaIdx: ti, votes: v });
    }
  }
  peaks.sort((a, b) => b.votes - a.votes);

  const lines: [[number, number], [number, number]][] = [];
  for (let i = 0; i < Math.min(maxLines, peaks.length); i++) {
    const pk = peaks[i];
    const ct = cosT[pk.thetaIdx];
    const st = sinT[pk.thetaIdx];
    const rho = pk.rho;
    // Clip line x*ct + y*st = rho to rectangle [0, w-1] x [0, h-1]
    const pts: [number, number][] = [];
    if (Math.abs(st) > 1e-8) {
      const y0 = rho / st;
      if (y0 >= -1e-6 && y0 <= h - 1 + 1e-6) pts.push([0, Math.max(0, Math.min(h - 1, y0))]);
      const y1 = (rho - (w - 1) * ct) / st;
      if (y1 >= -1e-6 && y1 <= h - 1 + 1e-6) pts.push([w - 1, Math.max(0, Math.min(h - 1, y1))]);
    }
    if (Math.abs(ct) > 1e-8) {
      const x0 = rho / ct;
      if (x0 >= -1e-6 && x0 <= w - 1 + 1e-6) pts.push([Math.max(0, Math.min(w - 1, x0)), 0]);
      const x1 = (rho - (h - 1) * st) / ct;
      if (x1 >= -1e-6 && x1 <= w - 1 + 1e-6) pts.push([Math.max(0, Math.min(w - 1, x1)), h - 1]);
    }
    if (pts.length >= 2) {
      // Pick the two most distant intersection points
      let bestA = pts[0];
      let bestB = pts[1];
      let bestD = -1;
      for (let a = 0; a < pts.length; a++) {
        for (let b = a + 1; b < pts.length; b++) {
          const dist = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
          if (dist > bestD) {
            bestD = dist;
            bestA = pts[a];
            bestB = pts[b];
          }
        }
      }
      lines.push([bestA, bestB]);
    }
  }
  return lines;
}

// ===========================================================================
// Rows 60, 63, 75, 79: ImageCases, ImageContents, ImageIdentify, ImageMesh
// ===========================================================================

function extractForegroundRegions(img: Image2DInput, opts?: ImageRegionOptions): ImageRegionCase[] {
  const g = extractGray2D('ImageCases', img);
  const h = g.length;
  const w = g[0].length;
  const thresh = opts?.threshold ?? FindThreshold(g, { method: 'Otsu' });
  const minArea = opts?.minArea ?? 1;
  const bin = g.map((row) => row.map((v) => (v > thresh ? 1 : 0)));
  const labels = ArrayComponents(bin, { background: 0, cornerNeighbors: true });

  const stats = new Map<
    number,
    {
      minR: number;
      maxR: number;
      minC: number;
      maxC: number;
      sumR: number;
      sumC: number;
      area: number;
      sumI: number;
    }
  >();
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const lbl = labels[r][c];
      if (lbl === 0) continue;
      let s = stats.get(lbl);
      if (!s) {
        s = { minR: r, maxR: r, minC: c, maxC: c, sumR: 0, sumC: 0, area: 0, sumI: 0 };
        stats.set(lbl, s);
      }
      if (r < s.minR) s.minR = r;
      if (r > s.maxR) s.maxR = r;
      if (c < s.minC) s.minC = c;
      if (c > s.maxC) s.maxC = c;
      s.sumR += r;
      s.sumC += c;
      s.area++;
      s.sumI += g[r][c];
    }
  }

  const out: ImageRegionCase[] = [];
  for (const [label, s] of stats.entries()) {
    if (s.area < minArea) continue;
    const bh = s.maxR - s.minR + 1;
    const bw = s.maxC - s.minC + 1;
    const extent = s.area / (bh * bw);
    const aspect = Math.max(bh, bw) / Math.max(1, Math.min(bh, bw));
    const category =
      aspect >= 3.5
        ? 'line'
        : extent >= 0.9 && aspect <= 1.25
          ? 'square'
          : extent >= 0.65
            ? 'blob'
            : 'region';
    out.push({
      label,
      category,
      boundingBox: [s.minR, s.minC, s.maxR, s.maxC],
      centroid: [s.sumR / s.area, s.sumC / s.area],
      area: s.area,
      meanIntensity: s.sumI / s.area,
    });
  }
  return out;
}

/**
 * Detect foreground region/object cases with bounding boxes and geometric
 * attributes (`Wolfram: ImageCases`).
 *
 * Uses Otsu thresholding + connected-component analysis (deterministic, no
 * external neural weights required).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param opts - Optional `{ threshold, minArea }`.
 */
export function ImageCases(img: Image2DInput, opts?: ImageRegionOptions): ImageRegionCase[] {
  return extractForegroundRegions(img, opts);
}

/**
 * Structured table of detected image regions and summary descriptors
 * (`Wolfram: ImageContents`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param opts - Optional `{ threshold, minArea }`.
 */
export function ImageContents(
  img: Image2DInput,
  opts?: ImageRegionOptions
): { count: number; regions: ImageRegionCase[] } {
  const regions = extractForegroundRegions(img, opts);
  return { count: regions.length, regions };
}

/**
 * Deterministic classical visual-structure classifier (`Wolfram: ImageIdentify`).
 *
 * Classifies an image by intensity variance, edge density, spatial gradient
 * smoothness, and connected-region count into structural categories (`'uniform'`,
 * `'gradient'`, `'geometric-shapes'`, `'edges'`, `'textured'`) without requiring
 * external ML weights.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 */
export function ImageIdentify(img: Image2DInput): ImageIdentifyResult {
  const g = extractGray2D('ImageIdentify', img);
  const h = g.length;
  const w = g[0].length;
  const n = h * w;
  let mean = 0;
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) mean += g[r][c];
  mean /= n;
  let varAcc = 0;
  let gradSum = 0;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const d = g[r][c] - mean;
      varAcc += d * d;
      const gx = c + 1 < w ? g[r][c + 1] - g[r][c] : 0;
      const gy = r + 1 < h ? g[r + 1][c] - g[r][c] : 0;
      gradSum += Math.hypot(gx, gy);
    }
  }
  const std = Math.sqrt(varAcc / n);
  const meanGrad = gradSum / n;
  const regions = std > 1e-9 ? extractForegroundRegions(g) : [];

  const scores: Record<string, number> = {
    uniform: std < 1e-6 ? 10 : 0.1 / (1 + std * 10),
    gradient: std >= 1e-6 && regions.length <= 2 && meanGrad <= std * 0.5 ? 4 : 0.3,
    'geometric-shapes': regions.length >= 1 && regions.length <= 12 && std >= 1e-6 ? 5 : 0.4,
    edges: meanGrad > std * 0.6 && std >= 1e-6 ? 4.5 : 0.3,
    textured: regions.length > 12 ? 5.5 : 0.2,
  };
  let total = 0;
  for (const v of Object.values(scores)) total += v;
  const probabilities: Record<string, number> = {};
  let bestLabel = 'uniform';
  let bestProb = -1;
  for (const [k, v] of Object.entries(scores)) {
    const p = v / total;
    probabilities[k] = p;
    if (p > bestProb) {
      bestProb = p;
      bestLabel = k;
    }
  }
  return { label: bestLabel, confidence: bestProb, probabilities };
}

/**
 * Extract a 2-D triangular mesh covering the foreground pixels of an image
 * (`Wolfram: ImageMesh`).
 *
 * Each foreground pixel `(r, c)` above `threshold` contributes two unit-cell
 * triangles sharing deduplicated grid vertices `[x, y] = [c, r]`.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ threshold }`.
 */
export function ImageMesh(img: Image2DInput, opts?: ImageRegionOptions): ImageMeshResult {
  const g = extractGray2D('ImageMesh', img);
  const h = g.length;
  const w = g[0].length;
  const thresh = opts?.threshold ?? FindThreshold(g, { method: 'Otsu' });
  const vertexMap = new Map<number, number>();
  const vertices: [number, number][] = [];
  const triangles: [number, number, number][] = [];
  const stride = w + 1;

  const getVertex = (r: number, c: number): number => {
    const key = r * stride + c;
    const existing = vertexMap.get(key);
    if (existing !== undefined) return existing;
    const id = vertices.length;
    vertices.push([c, r]);
    vertexMap.set(key, id);
    return id;
  };

  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (!(g[r][c] > thresh)) continue;
      const v00 = getVertex(r, c);
      const v01 = getVertex(r, c + 1);
      const v10 = getVertex(r + 1, c);
      const v11 = getVertex(r + 1, c + 1);
      triangles.push([v00, v01, v11], [v00, v11, v10]);
    }
  }
  return { vertices, triangles };
}

// ===========================================================================
// Rows 87, 88, 89: ImageSegmentationComponents, ImageSegmentationFilter, ImageStitch
// ===========================================================================

/**
 * Segment an image into connected intensity regions (`Wolfram: ImageSegmentationComponents`).
 *
 * Quantizes pixels into `levels` intensity bands (default `3`), labels connected
 * components (`1..K`), and optionally merges tiny components below `minSize` into
 * an adjacent region.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param opts - Optional `{ levels, minSize }`.
 */
export function ImageSegmentationComponents(
  img: Image2DInput,
  opts?: ImageSegmentationOptions
): number[][] {
  const g = extractGray2D('ImageSegmentationComponents', img);
  const h = g.length;
  const w = g[0].length;
  const levels = opts?.levels ?? 3;
  const minSize = opts?.minSize ?? 1;
  if (!Number.isInteger(levels) || levels < 1) {
    throw new RangeError('ImageSegmentationComponents: levels must be a positive integer');
  }
  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (g[r][c] < minV) minV = g[r][c];
      if (g[r][c] > maxV) maxV = g[r][c];
    }
  }
  const span = maxV > minV ? maxV - minV : 1;
  const quantized = g.map((row) =>
    row.map((v) => {
      let q = Math.floor(((v - minV) / span) * levels);
      if (q >= levels) q = levels - 1;
      return q + 1;
    })
  );
  const labels = ArrayComponents(quantized, { background: 0, cornerNeighbors: true });
  if (minSize <= 1) return labels;

  const counts = new Map<number, number>();
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const l = labels[r][c];
      counts.set(l, (counts.get(l) ?? 0) + 1);
    }
  }
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const l = labels[r][c];
      if ((counts.get(l) ?? 0) >= minSize) continue;
      // Reassign to largest adjacent label
      let bestL = l;
      let bestC = counts.get(l) ?? 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
          const nl = labels[nr][nc];
          const ncCount = counts.get(nl) ?? 0;
          if (ncCount > bestC) {
            bestC = ncCount;
            bestL = nl;
          }
        }
      }
      labels[r][c] = bestL;
    }
  }
  return labels;
}

/**
 * Edge-preserving bilateral segmentation smoothing filter
 * (`Wolfram: ImageSegmentationFilter`).
 *
 * Smooths pixels inside uniform regions while preserving sharp boundaries by
 * weighting neighbors by both spatial and intensity Gaussian similarity.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param opts - Optional `{ spatialSigma, rangeSigma, radius }`.
 */
export function ImageSegmentationFilter(
  img: Image2DInput,
  opts?: ImageSegmentationFilterOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('ImageSegmentationFilter', img);
  const sigmaS = opts?.spatialSigma ?? 2.0;
  if (!(sigmaS > 0) || !Number.isFinite(sigmaS)) {
    throw new RangeError('ImageSegmentationFilter: spatialSigma must be finite and > 0');
  }
  const rad = opts?.radius ?? Math.max(1, Math.min(8, Math.ceil(2 * sigmaS)));
  const twoSigS2 = 2 * sigmaS * sigmaS;

  const filterPlane = (plane: number[][]): number[][] => {
    const h = plane.length;
    const w = plane[0].length;
    let minV = Infinity;
    let maxV = -Infinity;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (plane[r][c] < minV) minV = plane[r][c];
        if (plane[r][c] > maxV) maxV = plane[r][c];
      }
    }
    const sigmaR = opts?.rangeSigma ?? Math.max(1e-6, 0.2 * Math.max(1, maxV - minV));
    const twoSigR2 = 2 * sigmaR * sigmaR;
    const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const center = plane[r][c];
        let num = 0;
        let den = 0;
        for (let dr = -rad; dr <= rad; dr++) {
          const nr = r + dr;
          if (nr < 0 || nr >= h) continue;
          for (let dc = -rad; dc <= rad; dc++) {
            const nc = c + dc;
            if (nc < 0 || nc >= w) continue;
            const v = plane[nr][nc];
            const dI = v - center;
            const wt = Math.exp(-(dr * dr + dc * dc) / twoSigS2 - (dI * dI) / twoSigR2);
            num += wt * v;
            den += wt;
          }
        }
        out[r][c] = den > 0 ? num / den : center;
      }
    }
    return out;
  };

  const outPlanes = p.planes.map(filterPlane);
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Stitch overlapping images into a composite panorama via translational
 * cross-correlation alignment and overlap averaging (`Wolfram: ImageStitch`).
 *
 * @param images - Non-empty array of overlapping 2-D/3-D images.
 * @param opts - Optional `{ maxShift, background }`.
 */
export function ImageStitch(
  images: readonly Image2DInput[],
  opts?: ImageStitchOptions
): number[][] | number[][][] | ImageObject {
  if (!Array.isArray(images) || images.length === 0) {
    throw new RangeError('ImageStitch: images must be a non-empty array');
  }
  const parsed = images.map((im) => extractPlanes('ImageStitch', im));
  const wasImage = parsed.some((p) => p.wasImage);
  const channels = Math.max(...parsed.map((p) => p.channels));
  const bg = opts?.background ?? 0;

  if (parsed.length === 1) {
    return assemblePlanes(parsed[0].planes, wasImage, parsed[0].colorSpace);
  }

  // Compute cumulative shifts relative to images[0]
  const offsets: [number, number][] = [[0, 0]];
  for (let i = 1; i < parsed.length; i++) {
    const prev = images[i - 1];
    const cur = images[i];
    const { shift } = ImageAlign(prev, cur, {
      maxShift:
        opts?.maxShift ??
        Math.min(24, Math.floor(Math.max(parsed[i - 1].width, parsed[i - 1].height) * 0.75)),
    });
    offsets.push([offsets[i - 1][0] + shift[0], offsets[i - 1][1] + shift[1]]);
  }

  let minR = Infinity;
  let minC = Infinity;
  let maxR = -Infinity;
  let maxC = -Infinity;
  for (let i = 0; i < parsed.length; i++) {
    const [or, oc] = offsets[i];
    if (or < minR) minR = or;
    if (oc < minC) minC = oc;
    if (or + parsed[i].height > maxR) maxR = or + parsed[i].height;
    if (oc + parsed[i].width > maxC) maxC = oc + parsed[i].width;
  }

  const outH = maxR - minR;
  const outW = maxC - minC;
  const outPlanes: number[][][] = Array.from({ length: channels }, () =>
    Array.from({ length: outH }, () => new Array<number>(outW).fill(0))
  );
  const counts: number[][] = Array.from({ length: outH }, () => new Array<number>(outW).fill(0));

  for (let i = 0; i < parsed.length; i++) {
    const p = parsed[i];
    const rOff = offsets[i][0] - minR;
    const cOff = offsets[i][1] - minC;
    for (let r = 0; r < p.height; r++) {
      for (let c = 0; c < p.width; c++) {
        counts[rOff + r][cOff + c]++;
        for (let ch = 0; ch < channels; ch++) {
          outPlanes[ch][rOff + r][cOff + c] += p.planes[Math.min(ch, p.channels - 1)][r][c];
        }
      }
    }
  }

  for (let r = 0; r < outH; r++) {
    for (let c = 0; c < outW; c++) {
      const cnt = counts[r][c];
      for (let ch = 0; ch < channels; ch++) {
        outPlanes[ch][r][c] = cnt > 0 ? outPlanes[ch][r][c] / cnt : bg;
      }
    }
  }

  const cs = channels === 1 ? 'Grayscale' : channels === 4 ? 'RGBA' : 'RGB';
  return assemblePlanes(outPlanes, wasImage, cs);
}
