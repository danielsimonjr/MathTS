import { it, expect } from 'vitest';
import { laurent, multiplyLaurent } from '@danielsimonjr/mathts-algebra';
import {
  insertReidemeisterI,
  insertReidemeisterII,
  reidemeisterMove,
  kauffmanBracket,
  jonesPolynomial,
  writhe,
  torusLink,
  braidClosure,
  primeKnot,
  primeKnotNames,
  analyzeDiagram,
} from '../src/index.js';

it('inserts kinks in either direction with the correct bracket factor', () => {
  for (const d of [braidClosure(1, []), torusLink(2, 2), torusLink(2, 3)])
    for (const sign of [1, -1] as const)
      for (const over of [true, false]) {
        const kink = insertReidemeisterI(d, [0, 0], sign, over);
        expect(writhe(kink)).toBe(writhe(d) + sign);
        expect(kauffmanBracket(kink)).toEqual(
          multiplyLaurent(kauffmanBracket(d), laurent(['A'], [[[3 * sign], -1n]]))
        );
        expect(jonesPolynomial(kink)).toEqual(jonesPolynomial(d));
        expect(kauffmanBracket(reidemeisterMove(kink, [kink.crossings.length]))).toEqual(
          kauffmanBracket(d)
        );
      }
});
it('joins distinct projection components and recovers isolated circles after move II', () => {
  const unlink = braidClosure(2, []);
  for (const s of [1, -1] as const) {
    const pair = insertReidemeisterII(unlink, [0, 0], [1, 0], s);
    expect(analyzeDiagram(pair).signs).toEqual([s, -s]);
    expect(reidemeisterMove(pair, [1, 2]).circles).toBe(2);
    expect(kauffmanBracket(pair)).toEqual(kauffmanBracket(unlink));
  }
  const trefoil = torusLink(2, 3);
  expect(kauffmanBracket(insertReidemeisterII(trefoil, [0, 2], [0, 0], 1))).toEqual(
    kauffmanBracket(trefoil)
  );
});
it('preserves writhe and bracket under seeded bigon insertions and removals', () => {
  let seed = 77;
  const next = () => (seed = (seed * 16807) % 2147483647);
  for (const name of primeKnotNames) {
    const d = primeKnot(name);
    const n = d.crossings.length;
    const over = next() % (2 * n);
    let changed = false;
    const start = next() % (2 * n);
    for (let j = 0; j < 2 * n; j++) {
      const under = (start + j) % (2 * n);
      if (under === over) continue;
      let result;
      try {
        result = insertReidemeisterII(d, [0, over], [0, under]);
      } catch (error) {
        expect(error).toBeInstanceOf(RangeError);
        continue;
      }
      expect(writhe(result)).toBe(writhe(d));
      expect(kauffmanBracket(result)).toEqual(kauffmanBracket(d));
      const restored = reidemeisterMove(result, [n + 1, n + 2]);
      expect(kauffmanBracket(restored)).toEqual(kauffmanBracket(d));
      changed = true;
      break;
    }
    expect(changed).toBe(true);
  }
}, 30000);
it('rejects missing arcs, incompatible faces and crossing signs', () => {
  const d = primeKnot('3_1');
  expect(() => insertReidemeisterI(d, [0, 6])).toThrow();
  expect(() => insertReidemeisterI(d, [0, 0], 0 as 1)).toThrow();
  expect(() => insertReidemeisterII(d, [0, 0], [0, 1])).toThrow(/bigon/);
  expect(() => insertReidemeisterII(d, [0, 0], [0, 2], 0 as 1)).toThrow();
  expect(() => insertReidemeisterII(torusLink(2, 4096), [0, 0], [0, 0])).toThrow(/limit/);
});
