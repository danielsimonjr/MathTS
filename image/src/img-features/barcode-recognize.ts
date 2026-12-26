/**
 * Linear barcode reader: Wolfram `BarcodeRecognize` for EAN-13, EAN-8, UPC-A, Code 39,
 * Code 128 and Interleaved 2 of 5.
 *
 * @packageDocumentation
 */

import { type RasterImage } from '../img-objects/raster.js';
import { computeOtsuThreshold } from '../img-wolfram/wolfram-image.js';
import { readIntensity } from './feature-detect.js';

/** Symbologies that {@link barcodeRecognize} reads. */
export type BarcodeFormat = 'EAN13' | 'EAN8' | 'UPCA' | 'Code39' | 'Code128' | 'ITF';

/** A barcode, as returned by {@link barcodeRecognize}. */
export interface BarcodeResult {
  /** Decoded text. */
  text: string;
  /** Symbology. */
  format: BarcodeFormat;
  /** `[row, column]` of the first and the last bar on the scan line, in reading order. */
  position: [[number, number], [number, number]];
}

/** Options for {@link barcodeRecognize}. */
export interface BarcodeRecognizeOptions {
  /** Symbologies to look for (default: all). */
  formats?: readonly BarcodeFormat[];
  /** Number of scan lines per direction, evenly spread over the image (default 32). */
  scanLines?: number;
}

const ALL_FORMATS: readonly BarcodeFormat[] = ['EAN13', 'EAN8', 'UPCA', 'Code39', 'Code128', 'ITF'];

/** Element widths of the EAN digits of set L; set G is each of them reversed. */
const EAN_WIDTHS = '3211 2221 2122 1411 1132 1231 1114 1312 1213 3112'.split(' ');
/** Set of the left digits (0 is L, 1 is G) for every first digit of EAN-13. */
const EAN_PARITY = '000000 001011 001101 001110 010011 011001 011100 010101 010110 011010'.split(
  ' '
);

/** Element widths of the Code 128 symbols 0 to 105. */
const CODE128_WIDTHS = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 ' +
  '112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 ' +
  '311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 ' +
  '112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 ' +
  '313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 ' +
  '122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 ' +
  '124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 ' +
  '114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'
).split(' ');
const CODE128_STOP = '2331112';

/** Wide (1) and narrow (0) elements of the Code 39 characters. */
const CODE39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. *$/+%';
const CODE39_WIDTHS = (
  '000110100 100100001 001100001 101100000 000110001 100110000 001110000 000100101 100100100 ' +
  '001100100 100001001 001001001 101001000 000011001 100011000 001011000 000001101 100001100 ' +
  '001001100 000011100 100000011 001000011 101000010 000010011 100010010 001010010 000000111 ' +
  '100000110 001000110 000010110 110000001 011000001 111000000 010010001 110010000 011010000 ' +
  '010000101 110000100 011000100 010010100 010101000 010100010 010001010 000101010'
).split(' ');

/** Wide (1) and narrow (0) elements of the Interleaved 2 of 5 digits. */
const ITF_WIDTHS = '00110 10001 01001 11000 00101 10100 01100 00011 10010 01010'.split(' ');

/** Runs of one scan line: even entries are light and odd entries are dark. */
interface ScanRuns {
  widths: number[];
  starts: number[];
}

function readRuns(line: Float64Array): ScanRuns {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of line) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const widths = [0];
  const starts = [0];
  if (hi === lo) return { widths: [line.length], starts };
  const t = computeOtsuThreshold(line);
  let dark = false;
  line.forEach((v, i) => {
    if (v <= t !== dark) {
      dark = !dark;
      widths.push(0);
      starts.push(i);
    }
    widths[widths.length - 1]!++;
  });
  if (dark) {
    widths.push(0);
    starts.push(line.length);
  }
  return { widths, starts };
}

/** Index of the pattern nearest to the runs from `at` on, or -1 when none is close. */
function matchWidths(w: readonly number[], at: number, patterns: readonly string[]): number {
  const n = patterns[0]!.length;
  if (at + n > w.length) return -1;
  let total = 0;
  for (let i = 0; i < n; i++) total += w[at + i]!;
  let best = -1;
  // Half a module of error per element on average is a miss.
  let bestError = 0.35 * n;
  patterns.forEach((p, k) => {
    let modules = 0;
    for (const c of p) modules += Number(c);
    let e = 0;
    for (let i = 0; i < n; i++) e += Math.abs((w[at + i]! * modules) / total - Number(p[i]));
    if (e < bestError) {
      bestError = e;
      best = k;
    }
  });
  return best;
}

/** Whether the light run `at` is a quiet zone of at least `modules` modules. */
function isQuiet(w: readonly number[], at: number, module: number, modules: number): boolean {
  return at === 0 || at === w.length - 1 || w[at]! >= modules * module;
}

/** Check digit rule of EAN and UPC: weights 1 and 3 from the right. */
function eanChecksum(digits: string): boolean {
  let s = 0;
  for (let i = 0; i < digits.length; i++) {
    s += Number(digits[digits.length - 1 - i]) * (i % 2 === 0 ? 1 : 3);
  }
  return s % 10 === 0;
}

type Decoder = (w: readonly number[], at: number) => { text: string; end: number } | null;

const reverse = (s: string): string => [...s].reverse().join('');
const EAN_LEFT = [...EAN_WIDTHS, ...EAN_WIDTHS.map(reverse)];

function decodeEan(count: 6 | 4): Decoder {
  return (w, at) => {
    const end = at + 3 + 4 * count + 5 + 4 * count + 3;
    if (end > w.length || matchWidths(w, at, ['111']) < 0) return null;
    const module = (w[at]! + w[at + 1]! + w[at + 2]!) / 3;
    if (!isQuiet(w, at - 1, module, 4) || !isQuiet(w, end, module, 4)) return null;
    if (matchWidths(w, at + 3 + 4 * count, ['11111']) < 0) return null;
    if (matchWidths(w, end - 3, ['111']) < 0) return null;
    let text = '';
    let parity = '';
    for (let i = 0; i < count; i++) {
      const k = matchWidths(w, at + 3 + 4 * i, EAN_LEFT);
      if (k < 0) return null;
      text += k % 10;
      parity += k < 10 ? '0' : '1';
    }
    if (count === 6) {
      const first = EAN_PARITY.indexOf(parity);
      if (first < 0) return null;
      text = first + text;
    } else if (parity !== '0000') return null;
    for (let i = 0; i < count; i++) {
      const k = matchWidths(w, at + 8 + 4 * (count + i), EAN_WIDTHS);
      if (k < 0) return null;
      text += k;
    }
    return eanChecksum(text) ? { text, end } : null;
  };
}

const decodeCode128: Decoder = (w, at) => {
  const start = matchWidths(w, at, CODE128_WIDTHS);
  if (start < 103) return null;
  let module = 0;
  for (let i = 0; i < 6; i++) module += w[at + i]! / 11;
  if (!isQuiet(w, at - 1, module, 5)) return null;
  const codes = [start];
  let p = at + 6;
  for (;;) {
    if (matchWidths(w, p, [CODE128_STOP]) === 0 && isQuiet(w, p + 7, module, 5)) break;
    const k = matchWidths(w, p, CODE128_WIDTHS);
    if (k < 0 || k > 102) return null;
    codes.push(k);
    p += 6;
  }
  const check = codes.pop();
  if (codes.length < 2) return null;
  if (codes.reduce((s, c, i) => s + c * Math.max(1, i), 0) % 103 !== check) return null;
  let set = 'ABC'[start - 103]!;
  let shift = false;
  let upper = false;
  let text = '';
  codes.slice(1).forEach((c) => {
    const use = shift ? (set === 'A' ? 'B' : 'A') : set;
    shift = false;
    if (use === 'C') {
      if (c < 100) text += String(c).padStart(2, '0');
      else if (c === 100) set = 'B';
      else if (c === 101) set = 'A';
      return;
    }
    if (c < 96) {
      const char = use === 'A' && c >= 64 ? c - 64 : c + 32;
      text += String.fromCharCode(upper ? char + 128 : char);
      upper = false;
    } else if (c === 98) shift = true;
    else if (c === 99) set = 'C';
    else if (c === 100) {
      if (use === 'A') set = 'B';
      else upper = true;
    } else if (c === 101) {
      if (use === 'B') set = 'A';
      else upper = true;
    }
  });
  return { text, end: p + 7 };
};

/** Wide-narrow pattern of `n` runs with step `stride`, or `null` when it is not two widths. */
function wideNarrow(w: readonly number[], at: number, n: number, stride = 1): string | null {
  const v: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = w[at + i * stride];
    if (x === undefined || x === 0) return null;
    v.push(x);
  }
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  if (hi < 1.5 * lo || hi > 5 * lo) return null;
  return v.map((x) => (x * 2 > lo + hi ? '1' : '0')).join('');
}

const decodeCode39: Decoder = (w, at) => {
  const read = (p: number): string | null => {
    const k = CODE39_WIDTHS.indexOf(wideNarrow(w, p, 9) ?? '');
    return k < 0 ? null : CODE39_CHARS[k]!;
  };
  if (read(at) !== '*') return null;
  const narrow = Math.min(...w.slice(at, at + 9));
  if (!isQuiet(w, at - 1, narrow, 5)) return null;
  let text = '';
  for (let p = at + 10; ; p += 10) {
    const c = read(p);
    if (c === null) return null;
    if (c === '*') {
      return text.length > 0 && isQuiet(w, p + 9, narrow, 5) ? { text, end: p + 9 } : null;
    }
    text += c;
  }
};

const decodeItf: Decoder = (w, at) => {
  if (matchWidths(w, at, ['1111']) < 0) return null;
  const narrow = (w[at]! + w[at + 1]! + w[at + 2]! + w[at + 3]!) / 4;
  if (!isQuiet(w, at - 1, narrow, 5)) return null;
  let text = '';
  for (let p = at + 4; ; p += 10) {
    const stop = w[p]! >= 1.5 * narrow && w[p + 1]! < 1.5 * narrow && w[p + 2]! < 1.5 * narrow;
    // A pair of digits has more bars after it, so a quiet zone here can only be the stop.
    if (stop && (p + 3 >= w.length - 1 || w[p + 3]! >= 5 * narrow)) {
      return text.length >= 4 ? { text, end: p + 3 } : null;
    }
    const a = ITF_WIDTHS.indexOf(wideNarrow(w, p, 5, 2) ?? '');
    const b = ITF_WIDTHS.indexOf(wideNarrow(w, p + 1, 5, 2) ?? '');
    if (a < 0 || b < 0) return null;
    text += `${a}${b}`;
  }
};

/** Formats in the order of the strength of their own error check. */
const DECODERS: readonly [BarcodeFormat, Decoder][] = [
  ['EAN13', decodeEan(6)],
  ['EAN8', decodeEan(4)],
  ['Code128', decodeCode128],
  ['Code39', decodeCode39],
  ['ITF', decodeItf],
];

/**
 * Reads linear barcodes in an image (Wolfram `BarcodeRecognize`).
 *
 * Horizontal and vertical scan lines are read in both directions, so the bars must be about
 * parallel to an image side. EAN, UPC and Code 128 symbols are checked with their check
 * digit; Code 39 and Interleaved 2 of 5 have none, and need two scan lines with the same text
 * unless the image has only one. Matrix codes such as QR are not read. An EAN-13 number that
 * starts with 0 is reported as `'UPCA'` with 12 digits, unless only `'EAN13'` is wanted.
 *
 * @param image - Gray or colour image, dark bars on a light background
 * @param options - `{ formats, scanLines = 32 }`
 * @returns Distinct barcodes in the order in which the scan lines find them
 */
export function barcodeRecognize(
  image: RasterImage,
  options: BarcodeRecognizeOptions = {}
): BarcodeResult[] {
  const fn = 'barcodeRecognize';
  const { rows, cols, data } = readIntensity(fn, image);
  const wanted = new Set(options.formats ?? ALL_FORMATS);
  for (const f of wanted) {
    if (!ALL_FORMATS.includes(f)) throw new TypeError(`${fn}: unsupported format "${String(f)}"`);
  }
  const lines = options.scanLines ?? 32;
  if (!Number.isInteger(lines) || lines < 1) {
    throw new RangeError(`${fn}: scanLines must be a positive integer`);
  }
  const found = new Map<string, BarcodeResult & { seen: number; needed: number }>();
  const scan = (
    line: Float64Array,
    place: (i: number) => [number, number],
    count: number
  ): void => {
    const { widths, starts } = readRuns(line);
    for (let at = 1; at < widths.length; at += 2) {
      for (const [name, decode] of DECODERS) {
        const upc = name === 'EAN13' && wanted.has('UPCA');
        if (!wanted.has(name) && !upc) continue;
        const hit = decode(widths, at);
        if (!hit) continue;
        const isUpc = upc && hit.text.startsWith('0');
        if (!isUpc && !wanted.has(name)) continue;
        const format = isUpc ? 'UPCA' : name;
        const text = isUpc ? hit.text.slice(1) : hit.text;
        const key = `${format}:${text}`;
        const known = found.get(key);
        if (known) known.seen++;
        else {
          const checked = name !== 'Code39' && name !== 'ITF';
          found.set(key, {
            text,
            format,
            position: [place(starts[at]!), place(starts[hit.end]! - 1)],
            seen: 1,
            needed: checked ? 1 : Math.min(2, count),
          });
        }
        at = hit.end - 1;
        break;
      }
    }
  };
  for (const vertical of [false, true]) {
    const across = vertical ? cols : rows;
    const length = vertical ? rows : cols;
    const count = Math.min(lines, across);
    for (let s = 0; s < count; s++) {
      const k = Math.floor(((s + 0.5) * across) / count);
      const line = Float64Array.from({ length }, (_, i) =>
        vertical ? data[i * cols + k]! : data[k * cols + i]!
      );
      const place = (i: number): [number, number] => (vertical ? [i, k] : [k, i]);
      scan(line, place, count);
      scan(line.reverse(), (i) => place(length - 1 - i), count);
    }
  }
  return [...found.values()]
    .filter((b) => b.seen >= b.needed)
    .map(({ text, format, position }) => ({ text, format, position }));
}
