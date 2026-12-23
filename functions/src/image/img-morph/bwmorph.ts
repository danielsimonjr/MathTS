/**
 * Morphological operations on 2-D binary images (MATLAB `bwmorph`).
 *
 * @packageDocumentation
 */

import { type Image2D, assert2DImage, flatTo2D } from '../img-core/types.js';
import { lookupIndices, neighborhoodOf } from './lut.js';
import { type PrattOperation, prattTables } from './pratt-patterns.js';

/** Operations of {@link bwmorph}. */
export type BwmorphOperation =
  | 'bothat'
  | 'branchpoints'
  | 'bridge'
  | 'clean'
  | 'close'
  | 'diag'
  | 'dilate'
  | 'endpoints'
  | 'erode'
  | 'fill'
  | 'hbreak'
  | 'majority'
  | 'open'
  | 'remove'
  | 'shrink'
  | 'skel'
  | 'spur'
  | 'thicken'
  | 'thin'
  | 'tophat';

interface Bitmap {
  data: Uint8Array;
  rows: number;
  cols: number;
}

/** The eight neighbours in order around the centre, from north clockwise. */
function ring(x: number[][]): number[] {
  return [x[0][1], x[0][2], x[1][2], x[2][2], x[2][1], x[2][0], x[1][0], x[0][0]];
}

/** Number of separate runs of ones around the ring. */
function runs(p: readonly number[]): number {
  return p.filter((v, i) => v === 1 && p[(i + 7) % 8] === 0).length;
}

/** Number of 8-connected groups among the neighbours, without the centre. */
function groups(p: readonly number[]): number {
  // A corner joins the two edge neighbours next to it; these also touch each other diagonally.
  const label = p.map((v, i) => (v === 1 ? i : -1));
  const join = (a: number, b: number): void => {
    if (label[a] < 0 || label[b] < 0) return;
    const [from, to] = [label[a], label[b]];
    label.forEach((l, i) => {
      if (l === from) label[i] = to;
    });
  };
  for (let i = 0; i < 8; i++) join(i, (i + 1) % 8);
  for (let i = 0; i < 8; i += 2) join(i, (i + 2) % 8);
  return new Set(label.filter((l) => l >= 0)).size;
}

/** True when the only neighbours are two corners of the same side. */
function cornersOfOneSide(p: readonly number[]): boolean {
  const on = p.flatMap((v, i) => (v === 1 ? [i] : []));
  return on.length === 2 && on[0] % 2 === 1 && on[1] % 2 === 1 && on[1] - on[0] !== 4;
}

/** Condition G1 and G2 of Guo and Hall's thinning, for the neighbours east-first. */
function thinCandidate(p: readonly number[]): boolean {
  // x[k] = E, NE, N, NW, W, SW, S, SE
  const x = [p[2], p[1], p[0], p[7], p[6], p[5], p[4], p[3]];
  let crossings = 0;
  let n1 = 0;
  let n2 = 0;
  for (let k = 0; k < 4; k++) {
    if (x[2 * k] === 0 && (x[2 * k + 1] === 1 || x[(2 * k + 2) % 8] === 1)) crossings++;
    n1 += x[(2 * k + 7) % 8] | x[2 * k];
    n2 += x[2 * k] | x[2 * k + 1];
  }
  const n = Math.min(n1, n2);
  return crossings === 1 && n >= 2 && n <= 3;
}

type PixelRule = (x: number[][], p: readonly number[]) => boolean;

/** The value of the centre after one step, for the operations with a 3 x 3 rule. */
const RULES = {
  // Two corners of one side alone do not count (119 patterns set an element, as in Octave).
  bridge: (x, p) => x[1][1] === 1 || (groups(p) >= 2 && !cornersOfOneSide(p)),
  branchpoints: (x, p) => x[1][1] === 1 && runs(p) >= 3,
  clean: (x, p) => x[1][1] === 1 && p.includes(1),
  diag: (x, p) =>
    x[1][1] === 1 || [0, 2, 4, 6].some((k) => p[k] === 1 && p[k + 1] === 0 && p[(k + 2) % 8] === 1),
  dilate: (x, p) => x[1][1] === 1 || p.includes(1),
  endpoints: (x, p) => x[1][1] === 1 && (runs(p) === 1 || !p.includes(1)),
  fill: (x, p) => x[1][1] === 1 || (p[0] & p[2] & p[4] & p[6]) === 1,
  hbreak: (x, p) => {
    if (x[1][1] === 0) return false;
    const key = p.join('');
    return key !== '11011101' && key !== '01110111';
  },
  majority: (x) => x.flat().reduce((a, b) => a + b, 0) >= 5,
  remove: (x, p) => x[1][1] === 1 && (p[0] & p[2] & p[4] & p[6]) === 0,
  spur: (x, p) =>
    x[1][1] === 1 && !(p[0] + p[2] + p[4] + p[6] === 0 && p[1] + p[3] + p[5] + p[7] === 1),
  // The two sub-iterations of 'thin'; G3 looks at the north-east and the south-west side.
  thinA: (x, p) =>
    x[1][1] === 1 && !(thinCandidate(p) && ((p[0] | p[1] | (1 - p[3])) & p[2]) === 0),
  thinB: (x, p) =>
    x[1][1] === 1 && !(thinCandidate(p) && ((p[4] | p[5] | (1 - p[7])) & p[6]) === 0),
} satisfies Record<string, PixelRule>;

type RuleName = keyof typeof RULES;

const tables = new Map<RuleName, Uint8Array>();

function ruleTable(name: RuleName): Uint8Array {
  let t = tables.get(name);
  if (!t) {
    const rule: PixelRule = RULES[name];
    t = Uint8Array.from({ length: 512 }, (_, code) => {
      const x = neighborhoodOf(code, 3);
      return rule(x, ring(x)) ? 1 : 0;
    });
    tables.set(name, t);
  }
  return t;
}

const look = (bw: Bitmap, table: Uint8Array): Bitmap => ({
  ...bw,
  data: Uint8Array.from(lookupIndices(bw.data, bw.rows, bw.cols, 3), (k) => table[k]),
});

const rule = (bw: Bitmap, name: RuleName): Bitmap => look(bw, ruleTable(name));

const complementOf = (bw: Bitmap): Bitmap => ({ ...bw, data: bw.data.map((v) => 1 - v) });

/** Erosion by the 3 x 3 square; elements outside the image do not take part. */
const erode3 = (bw: Bitmap): Bitmap => complementOf(rule(complementOf(bw), 'dilate'));

const dilate3 = (bw: Bitmap): Bitmap => rule(bw, 'dilate');

const combine = (a: Bitmap, f: (v: number, i: number) => boolean): Bitmap => ({
  ...a,
  data: a.data.map((v, i) => (f(v, i) ? 1 : 0)),
});

/** One pass of a two-stage Pratt operation. */
function prattStep(bw: Bitmap, op: PrattOperation): Bitmap {
  const { mark, keep } = prattTables(op);
  const marks = look(bw, mark);
  const kept = look(marks, keep);
  return combine(bw, (v, i) => v === 1 && (marks.data[i] === 0 || kept.data[i] === 1));
}

const same = (a: Bitmap, b: Bitmap): boolean => a.data.every((v, i) => v === b.data[i]);

/** Applies `step` at most `n` times, until nothing changes. */
function repeat(bw: Bitmap, n: number, step: (b: Bitmap) => Bitmap): Bitmap {
  let cur = bw;
  for (let i = 0; i < n; i++) {
    const next = step(cur);
    if (same(cur, next)) break;
    cur = next;
  }
  return cur;
}

/** Thickening: thins the padded complement, then fills diagonals. */
function thicken(bw: Bitmap, n: number): Bitmap {
  const pad = 2 * Math.min(Math.max(bw.rows, bw.cols), n);
  const rows = bw.rows + 2 * pad;
  const cols = bw.cols + 2 * pad;
  const data = new Uint8Array(rows * cols).fill(1);
  for (let r = 0; r < bw.rows; r++) {
    for (let c = 0; c < bw.cols; c++) {
      data[(r + pad) * cols + c + pad] = 1 - bw.data[r * bw.cols + c];
    }
  }
  const thin = rule(
    repeat({ data, rows, cols }, n, (b) => prattStep(b, 'T')),
    'diag'
  );
  return {
    ...bw,
    data: bw.data.map((_, i) => {
      const r = Math.floor(i / bw.cols);
      return 1 - thin.data[(r + pad) * cols + (i - r * bw.cols) + pad];
    }),
  };
}

function runMorph(fn: string, bw: Bitmap, operation: BwmorphOperation, n: number): Bitmap {
  switch (operation) {
    // One pass, whatever n is: the second pass has no effect or no meaning.
    case 'bridge':
    case 'clean':
    case 'diag':
    case 'fill':
    case 'hbreak':
    case 'remove':
    case 'branchpoints':
      return rule(bw, operation);
    case 'open':
      return dilate3(erode3(bw));
    case 'close':
      return erode3(dilate3(bw));
    case 'tophat': {
      const opened = dilate3(erode3(bw));
      return combine(bw, (v, i) => v === 1 && opened.data[i] === 0);
    }
    case 'bothat': {
      const closed = erode3(dilate3(bw));
      return combine(bw, (v, i) => v === 0 && closed.data[i] === 1);
    }
    case 'dilate':
      return repeat(bw, n, dilate3);
    case 'erode':
      return repeat(bw, n, erode3);
    case 'endpoints':
    case 'majority':
    case 'spur':
      return repeat(bw, n, (b) => rule(b, operation));
    case 'thin':
      return repeat(bw, n, (b) => rule(rule(b, 'thinA'), 'thinB'));
    case 'shrink':
      return repeat(bw, n, (b) => prattStep(b, 'S'));
    case 'skel':
      return rule(
        repeat(bw, n, (b) => prattStep(b, 'K')),
        'bridge'
      );
    case 'thicken':
      return thicken(bw, n);
    default:
      throw new TypeError(`${fn}: unknown operation "${String(operation)}"`);
  }
}

/**
 * Morphological operations on a binary image (MATLAB `bwmorph`).
 *
 * | Operation | Effect on an element |
 * | --- | --- |
 * | `'bothat'`, `'tophat'` | closing minus image; image minus opening (3 x 3 square) |
 * | `'branchpoints'` | keeps the elements where at least three branches meet |
 * | `'bridge'` | sets a 0 that joins two unconnected neighbours, except two corners of one side |
 * | `'clean'` | clears an isolated 1 |
 * | `'close'`, `'open'`, `'dilate'`, `'erode'` | with the 3 x 3 square |
 * | `'diag'` | fills diagonal gaps, to remove the 8-connectivity of the background |
 * | `'endpoints'` | keeps the elements whose neighbours form a single run |
 * | `'fill'` | sets a 0 with four 4-connected neighbours |
 * | `'hbreak'` | breaks an H connection |
 * | `'majority'` | sets the element when five of the nine are set, else clears it |
 * | `'remove'` | clears interior elements |
 * | `'shrink'`, `'skel'`, `'thin'` | shrink to points or rings, skeleton, thin lines |
 * | `'spur'` | clears an end that hangs on one diagonal neighbour |
 * | `'thicken'` | adds elements outside, without joining separate objects |
 *
 * `'shrink'`, `'skel'` and `'thicken'` use the pattern tables of Pratt, *Digital Image
 * Processing*; `'thin'` uses the parallel algorithm of Guo and Hall. MATLAB does not publish
 * the rule of `'branchpoints'`: here an element counts when its neighbours form at least three
 * separate runs.
 *
 * @param bw - Binary image; non-zero elements are true
 * @param operation - Name of the operation
 * @param n - Number of repetitions (default 1); `Infinity` repeats until nothing changes
 * @returns Array of 0 and 1
 *
 * @example
 * bwmorph([[1, 1, 1], [1, 1, 1], [1, 1, 1]], 'remove') // [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
 */
export function bwmorph(bw: Image2D, operation: BwmorphOperation, n: number = 1): number[][] {
  const fn = 'bwmorph';
  const { rows, cols, data } = assert2DImage(fn, bw, true);
  if (typeof n !== 'number') throw new TypeError(`${fn}: n must be a number`);
  if (n !== Infinity && (!Number.isInteger(n) || n < 0)) {
    throw new RangeError(`${fn}: n must be a non-negative integer or Infinity`);
  }
  const src: Bitmap = { data: Uint8Array.from(data, (v) => (v === 0 ? 0 : 1)), rows, cols };
  const once = runMorph(fn, src, operation, n);
  return flatTo2D(Float64Array.from((n === 0 ? src : once).data), rows, cols);
}
