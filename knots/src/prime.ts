import { diagramFromDowker } from './codes.js';
import type { PlanarDiagram } from './diagram.js';

// Independently enumerated DT projections. Reproduce with tools/prime-knots.mjs
// and tools/compare-knotinfo.py. Each triple encodes the unsigned partner
// permutation, the alternating crossing sign mask and the crossing change mask.
const candidates: Record<string, readonly [string, number, number]> = {
  '3_1': ['231', 0, 0],
  '4_1': ['2341', 5, 0],
  '5_1': ['34512', 0, 0],
  '5_2': ['24513', 0, 0],
  '6_1': ['246513', 18, 0],
  '6_2': ['245613', 18, 0],
  '6_3': ['245163', 11, 0],
  '7_1': ['4567123', 0, 0],
  '7_2': ['2576143', 0, 0],
  '7_3': ['3567124', 0, 0],
  '7_4': ['3567214', 0, 0],
  '7_5': ['2567143', 0, 0],
  '7_6': ['2461735', 80, 0],
  '7_7': ['2456173', 90, 0],
  '8_1': ['25876143', 34, 0],
  '8_2': ['25678134', 34, 0],
  '8_3': ['36587214', 102, 0],
  '8_4': ['35687214', 102, 0],
  '8_5': ['34617825', 68, 0],
  '8_6': ['25786143', 34, 0],
  '8_7': ['25671834', 236, 0],
  '8_8': ['24618735', 244, 0],
  '8_9': ['35678214', 102, 0],
  '8_10': ['24617835', 244, 0],
  '8_11': ['25678143', 34, 0],
  '8_12': ['24751836', 77, 0],
  '8_13': ['25671843', 236, 0],
  '8_14': ['24571836', 18, 0],
  '8_15': ['24617385', 0, 0],
  '8_16': ['34762815', 186, 0],
  '8_17': ['34672815', 86, 0],
  '8_18': ['34567812', 85, 0],
  '8_19': ['34617825', 68, 68],
  '8_20': ['24617835', 11, 68],
  '8_21': ['24617385', 0, 36],
};

/** Names in crossing and table order, one entry per prime knot up to reflection through eight crossings. */
export const primeKnotNames: readonly string[] = Object.freeze(Object.keys(candidates));

/**
 * Return a fresh oriented diagram of a Rolfsen-table prime knot through eight crossings.
 * Use the mirror operation for the other handedness.
 */
export function primeKnot(name: string): PlanarDiagram {
  if (!Object.hasOwn(candidates, name)) throw new RangeError('Unknown prime knot name');
  const [key, sign, over] = candidates[name];
  const partners = [...key].map(Number);
  return diagramFromDowker({
    even: partners.map((x, i) => ((over >> i) & 1 ? 2 : -2) * x),
    signs: partners.map((_, i) => (((sign ^ over) >> i) & 1 ? -1 : 1)),
  });
}
