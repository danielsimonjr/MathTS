/**
 * Hit-or-miss tables of the two-stage thinning family in W. K. Pratt, *Digital Image
 * Processing*, chapter 14 (morphological image processing): the conditional mark patterns of
 * stage one and the unconditional mark patterns of stage two, for shrinking (`S`), thinning
 * (`T`) and skeletonizing (`K`).
 *
 * A pattern is written row by row, three characters per row.
 *
 * @packageDocumentation
 */

import { neighborhoodOf } from './lut.js';

/** Operation that a pattern belongs to: shrink, thin or skeletonize. */
export type PrattOperation = 'S' | 'T' | 'K';

/** The pattern and its rotations by 90, 180 and 270 degrees. */
function rotations(p: string): string[] {
  const turn = (q: string): string => [6, 3, 0, 7, 4, 1, 8, 5, 2].map((i) => q[i]).join('');
  const out = [p];
  for (let i = 0; i < 3; i++) out.push(turn(out[i]));
  return out;
}

const all = (...patterns: string[]): string[] => patterns.flatMap(rotations);

/** Stage one: `[operations, patterns]`. */
const CONDITIONAL: readonly (readonly [string, readonly string[]])[] = [
  ['S', all('001010000', '000011000')],
  ['S', all('001011000', '011010000')],
  ['TK', all('010011000')],
  ['STK', all('001011001')],
  ['ST', ['110011000', '010011001', '011110000', '001011010']],
  ['ST', ['011011000', '110110000', '000110110', '000011011']],
  ['ST', ['110011001', '011110100']],
  ['STK', all('111011000', '011011001')],
  ['STK', all('111011001')],
  ['STK', all('011011011')],
  ['STK', all('111011011', '011011111')],
  ['STK', all('111011111')],
  ['K', all('111111011')],
];

/**
 * Stage two. `M` is a mark of stage one, `0` no mark, `D` either; at least one of the letters
 * `A`, `B`, `C` must be a mark.
 */
const UNCONDITIONAL: readonly (readonly [string, readonly string[]])[] = [
  // Spur, single 4-connection
  ['ST', ['00M0M0000', 'M000M0000']],
  ['K', all('00M0M0000')],
  ['ST', ['0000M00M0', '0000MM000']],
  ['K', all('0000M00M0')],
  // L cluster (thinning only), L corner
  [
    'T',
    [
      ...['00M0MM000', '0MM0M0000', 'MM00M0000', 'M00MM0000'],
      ...['000MM0M00', '0000M0MM0', '0000M00MM', '0000MM00M'],
    ],
  ],
  ['K', all('0M00MM000')],
  // 4-connected offset
  ['ST', ['0MMMM0000', 'MM00MM000', '0M00MM00M', '00M0MM0M0']],
  // Spur corner cluster
  ['ST', ['0AM0MBM00', 'MB0AM000M', '00MAM0MB0', 'M000MB0AM']],
  // Corner cluster
  ['ST', ['MMDMMDDDD']],
  ['K', all('MMDMMDDDD')],
  // Tee branch
  [
    'ST',
    [
      ...['DM0MMMD00', '0MDMMM00D', '00DMMM0MD', 'D00MMMDM0'],
      ...['DMDMM00M0', '0M0MM0DMD', '0M00MMDMD', 'DMD0MM0M0'],
    ],
  ],
  ['K', all('DMDMMMDDD')],
  // Vee branch
  ['STK', ['MDMDMDABC', 'MDCDMBMDA', 'CBADMDMDM', 'ADMBMDCDM']],
  // Diagonal branch
  ['STK', ['DM00MMM0D', '0MDMM0D0M', 'D0MMM00MD', 'M0D0MMDM0']],
];

const matchesConditional = (bits: string, p: string): boolean => bits === p;

function matchesUnconditional(bits: string, p: string): boolean {
  let letters = false;
  let marked = false;
  for (let i = 0; i < 9; i++) {
    const on = bits[i] === '1';
    if (p[i] === 'M' ? !on : p[i] === '0' && on) return false;
    if (p[i] >= 'A' && p[i] <= 'C') {
      letters = true;
      marked ||= on;
    }
  }
  return !letters || marked;
}

function buildTable(
  patterns: typeof CONDITIONAL,
  op: PrattOperation,
  matches: (bits: string, p: string) => boolean
): Uint8Array {
  const active = patterns.filter(([ops]) => ops.includes(op)).flatMap(([, ps]) => ps);
  return Uint8Array.from({ length: 512 }, (_, code) => {
    const bits = neighborhoodOf(code, 3).flat().join('');
    return active.some((p) => matches(bits, p)) ? 1 : 0;
  });
}

const cache = new Map<PrattOperation, { mark: Uint8Array; keep: Uint8Array }>();

/** The two 512-element tables of an operation, indexed by the neighbourhood code of `lut.ts`. */
export function prattTables(op: PrattOperation): { mark: Uint8Array; keep: Uint8Array } {
  let t = cache.get(op);
  if (!t) {
    t = {
      mark: buildTable(CONDITIONAL, op, matchesConditional),
      keep: buildTable(UNCONDITIONAL, op, matchesUnconditional),
    };
    cache.set(op, t);
  }
  return t;
}
