import { describe, it, expect } from 'vitest';
import {
  laurent,
  multiplyLaurent,
  formatLaurent,
  evaluateLaurent,
} from '@danielsimonjr/mathts-algebra';
import {
  seifertMatrix,
  levineTristramSignature,
  linkSignature,
  khovanovHomology,
  colouredJonesPolynomial,
  braidClosure,
  torusLink,
  mirrorDiagram,
  analyzeDiagram,
  jonesPolynomial,
  alexanderPolynomial,
  linkDeterminant,
} from '../src/index.js';

const trefoil = torusLink(2, 3);
const eight = braidClosure(3, [1, -2, 1, -2]);

// Independent Leibniz determinant on small matrices for checking the Seifert pairing.
function det(m: bigint[][]): bigint {
  if (!m.length) return 1n;
  return m[0].reduce(
    (s, x, j) =>
      x ? s + (j % 2 ? -x : x) * det(m.slice(1).map((row) => row.filter((_, k) => k !== j))) : s,
    0n
  );
}
const abs = (x: bigint) => (x < 0n ? -x : x);

describe('Seifert forms of braid closures', () => {
  it('fixes the positive twist and interleaving conventions', () => {
    expect(seifertMatrix(2, [1, 1, 1])).toEqual([
      [-1n, 1n],
      [0n, -1n],
    ]);
    expect(seifertMatrix(2, [-1, -1, -1])).toEqual([
      [1n, 0n],
      [-1n, 1n],
    ]);
    expect(seifertMatrix(3, [1, -2, 1, -2])).toEqual([
      [-1n, 1n],
      [0n, 1n],
    ]);
    expect(seifertMatrix(2, [])).toEqual([[0n]]);
    expect(seifertMatrix(1, [])).toEqual([]);
  });
  it('agrees with Alexander polynomials, Fox cofactors and Goeritz signatures on signed braid words', () => {
    let seed = 19;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let run = 0; run < 24; run++) {
      const n = run % 2 ? 3 : 4;
      const word = Array.from(
        { length: 7 },
        () => (random() < 0.5 ? -1 : 1) * (1 + Math.floor(random() * (n - 1)))
      );
      const m = seifertMatrix(n, word);
      const link = braidClosure(n, word);
      const sym = m.map((r, i) => r.map((v, j) => v + m[j][i]));
      expect(abs(det(sym))).toBe(linkDeterminant(link));
      expect(levineTristramSignature(n, word, 2)).toBe(linkSignature(link));
      const scaled = m.map((r, i) => r.map((v, j) => 4n * v - m[j][i]));
      const alex = evaluateLaurent(alexanderPolynomial(n, word), [2n]);
      expect(abs(det(scaled)) * alex.denominator).toBe(
        abs(alex.numerator) * 2n ** BigInt(m.length)
      );
    }
  }, 30000);
  it('handles singular and isotropic Hermitian pivots at exact roots of unity', () => {
    const w = [1, 1, 1];
    expect(levineTristramSignature(2, w, 1)).toBe(0);
    expect(levineTristramSignature(2, w, 7)).toBe(0);
    expect(levineTristramSignature(2, w, 6)).toBe(-1);
    expect(levineTristramSignature(2, w, 5)).toBe(-2);
    expect(levineTristramSignature(2, w, 7, -2)).toBe(-2);
    expect(levineTristramSignature(2, [-1, -1, -1], 7, 2)).toBe(2);
    expect(levineTristramSignature(3, [1, 2, -1, -2], 5)).toBe(0);
    expect(levineTristramSignature(3, [1, -2, 1, -2], 5)).toBe(0);
    expect(() => levineTristramSignature(2, w, 33)).toThrow();
    expect(() => levineTristramSignature(18, [], 2)).toThrow();
    expect(() => seifertMatrix(130, [])).toThrow();
  });
});

describe('unreduced even Khovanov groups', () => {
  it('records torsion and its mirror shift', () => {
    const kh = khovanovHomology(trefoil);
    expect(kh.map((g) => [g.i, g.j, g.freeRank, g.torsion])).toEqual([
      [0, 1, 1, []],
      [0, 3, 1, []],
      [2, 5, 1, []],
      [3, 7, 0, [2n]],
      [3, 9, 1, []],
    ]);
    expect(khovanovHomology(trefoil, 'Q')).toEqual(kh.filter((g) => g.freeRank));
    expect(khovanovHomology(mirrorDiagram(trefoil)).find((g) => g.torsion.length)).toEqual({
      i: -2,
      j: -7,
      freeRank: 0,
      torsion: [2n],
    });
    expect(
      khovanovHomology(eight)
        .filter((g) => g.torsion.length)
        .map((g) => g.j)
    ).toEqual([-3, 3]);
  });
  it('recovers Jones from the graded Euler characteristic, including free circles', () => {
    for (const diagram of [
      trefoil,
      eight,
      torusLink(2, 2),
      braidClosure(3, [1]),
      braidClosure(2, []),
    ]) {
      const sign = analyzeDiagram(diagram).components.length % 2 ? 1n : -1n;
      const euler = laurent(
        ['T'],
        khovanovHomology(diagram).map(
          ({ i, j, freeRank }) => [[j], BigInt(i % 2 ? -freeRank : freeRank)] as const
        )
      );
      expect(euler).toEqual(
        multiplyLaurent(
          jonesPolynomial(diagram),
          laurent(
            ['T'],
            [
              [[1], sign],
              [[-1], sign],
            ]
          )
        )
      );
    }
  });
  it('preserves groups under Reidemeister I, II and III', () => {
    for (const g of [1, -1])
      expect(khovanovHomology(braidClosure(2, [g]))).toEqual(khovanovHomology(braidClosure(1, [])));
    expect(khovanovHomology(braidClosure(2, [1, -1]))).toEqual(
      khovanovHomology(braidClosure(2, []))
    );
    expect(khovanovHomology(braidClosure(3, [1, 2, 1, -2]))).toEqual(
      khovanovHomology(braidClosure(3, [2, 1, 2, -2]))
    );
  });
  it('rejects excessive cube ranks and basis counts before dense allocations', () => {
    expect(() => khovanovHomology(torusLink(2, 9))).toThrow();
    expect(() => khovanovHomology(torusLink(2, 7))).toThrow(/rank/);
    expect(() => khovanovHomology({ ...braidClosure(5, [1, 2, 3, 4]), circles: 8 })).toThrow(
      /enhanced/
    );
  });
});

describe('zero-framed reduced coloured Jones', () => {
  it('normalizes the unknot and recovers ordinary Jones at colour two', () => {
    for (let c = 1; c <= 4; c++)
      for (const word of [[1], [-1], []]) {
        expect(
          formatLaurent(colouredJonesPolynomial(braidClosure(word.length ? 2 : 1, word), c))
        ).toBe('1');
      }
    for (const d of [trefoil, eight, mirrorDiagram(trefoil)]) {
      expect(colouredJonesPolynomial(d, 2)).toEqual(jonesPolynomial(d));
    }
  });
  it('matches a separate two-strand fusion-channel sum coefficient by coefficient', () => {
    const quantum = (n: number) =>
      laurent(
        ['T'],
        Array.from({ length: n }, (_, i) => [[n - 1 - 2 * i], 1n] as const)
      );
    for (const c of [3, 4]) {
      const n = c - 1;
      const lhs = multiplyLaurent(colouredJonesPolynomial(trefoil, c), quantum(c));
      const rhs = laurent(
        ['T'],
        Array.from({ length: c }, (_, j) =>
          quantum(2 * j + 1).terms.map(
            ([[x]]) => [[x + 3 * (n * (n + 2) - j * (j + 1))], (n - j) % 2 ? -1n : 1n] as const
          )
        ).flat()
      );
      expect(lhs).toEqual(rhs);
    }
  }, 30000);
  it('checks mirror inversion and stabilization after removing framing', () => {
    const j = colouredJonesPolynomial(trefoil, 3);
    expect(formatLaurent(j)).toBe('T^22 - T^20 - T^18 + T^16 - T^14 + T^10 + T^4');
    expect(colouredJonesPolynomial(mirrorDiagram(trefoil), 3)).toEqual(
      laurent(
        ['T'],
        j.terms.map(([[x], a]) => [[-x], a] as const)
      )
    );
    for (const g of [2, -2])
      expect(colouredJonesPolynomial(braidClosure(3, [1, 1, 1, g]), 3)).toEqual(j);
  });
  it('checks knot, colour and cable bounds', () => {
    expect(() => colouredJonesPolynomial(torusLink(2, 2), 2)).toThrow();
    expect(() => colouredJonesPolynomial(trefoil, 5)).toThrow();
    expect(() => colouredJonesPolynomial(torusLink(2, 15), 4)).toThrow();
  });
});
