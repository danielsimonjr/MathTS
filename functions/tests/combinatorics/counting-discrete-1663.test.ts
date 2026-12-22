/**
 * Parity tests for issue #1663 — BellY, CycleIndexPolynomial, DeBruijnSequence,
 * Groupings, KaryTree, FiniteAbelianGroupCount (OEIS A000688), FiniteGroupCount (OEIS A000001),
 * ClusteringTree (SciPy 1.18 oracle), FindShortestTour, SubstitutionSystem,
 * AxiomaticTheory, FindEquationalProof, and GenerateSymmetricKey.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  bellNumbers,
  stirlingS2,
  catalan,
  lahNumber,
  bellY,
  cycleIndexPolynomial,
  deBruijnSequence,
  groupings,
  karyTree,
  finiteAbelianGroupCount,
  finiteGroupCount,
  cyclicGroup,
  dihedralGroup,
  alternatingGroup,
  clusteringTree,
  findShortestTour,
  substitutionSystem,
  axiomaticTheory,
  findEquationalProof,
  generateSymmetricKey,
  type ClusteringLinkage,
} from '../../src/index.js';

interface OracleData {
  bellPartial: Array<{ n: number; k: number; value: string }>;
  bellComplete: Array<{ n: number; value: string }>;
  abelianGroupCounts: Array<{ n: number; count: string }>;
  polyaNecklaces: Array<{ n: number; k: number; cyclic: string; dihedral: string }>;
  clustering: {
    points: number[][];
    methods: Record<
      ClusteringLinkage,
      Array<{ clusterA: number; clusterB: number; distance: number; size: number }>
    >;
  };
  tsp: {
    points: number[][];
    optimalLength: number;
  };
}

const oracle: OracleData = JSON.parse(
  readFileSync(new URL('./combinatorics-1663-sympy-ref.json', import.meta.url), 'utf8')
);

describe('issue #1663 — BellY, CycleIndexPolynomial, DeBruijnSequence, Groupings, KaryTree', () => {
  it('bellY matches SymPy 1.14 partial/complete Bell polynomials and Stirling/Bell/Lah identities', () => {
    const primesNum = [2, 3, 5, 7, 11, 13];
    const primesBig = [2n, 3n, 5n, 7n, 11n, 13n];
    for (const tc of oracle.bellPartial) {
      expect(bellY(tc.n, tc.k, primesNum)).toBe(Number(tc.value));
      expect(bellY(tc.n, tc.k, primesBig)).toBe(BigInt(tc.value));
    }
    for (const tc of oracle.bellComplete) {
      expect(bellY(tc.n, primesNum)).toBe(Number(tc.value));
      expect(bellY(tc.n, primesBig)).toBe(BigInt(tc.value));
    }

    // Combinatorial identities: Stirling S2, Bell numbers, Lah numbers
    const ones = [1, 1, 1, 1, 1, 1, 1];
    for (let n = 0; n <= 6; n++) {
      expect(bellY(n, ones)).toBe(bellNumbers(n));
      for (let k = 0; k <= n; k++) {
        expect(bellY(n, k, ones)).toBe(stirlingS2(n, k));
      }
    }
    const factorials = [1, 2, 6, 24, 120, 720];
    for (let n = 1; n <= 6; n++) {
      for (let k = 1; k <= n; k++) {
        expect(bellY(n, k, factorials)).toBe(lahNumber(n, k));
      }
    }
    expect(() => bellY(-1, 0, [])).toThrow(RangeError);
    expect(() => bellY(4, 2, [1])).toThrow(RangeError);
  });

  it('cycleIndexPolynomial matches Pólya necklace/bracelet counts and A4 cycle index', () => {
    for (const tc of oracle.polyaNecklaces) {
      const zC = cycleIndexPolynomial(cyclicGroup(tc.n));
      const zD = cycleIndexPolynomial(dihedralGroup(tc.n));
      expect(zC.polyaCount(tc.k)).toBe(BigInt(tc.cyclic));
      expect(zD.polyaCount(tc.k)).toBe(BigInt(tc.dihedral));
      expect(zC.evaluate(Array(tc.n).fill(tc.k))).toBeCloseTo(Number(tc.cyclic), 12);
    }

    // Z(A4) = (1/12) x1^4 + (1/4) x2^2 + (2/3) x1 x3
    const zA4 = cycleIndexPolynomial(alternatingGroup(4), ['s1', 's2', 's3', 's4']);
    expect(zA4.groupOrder).toBe(12n);
    expect(zA4.terms.length).toBe(3);
    // Regular tetrahedron face colorings with k=2 colors: (1/12)(16 + 3*4 + 8*4) = 60/12 = 5
    expect(zA4.polyaCount(2)).toBe(5n);
    expect(zA4.evaluate({ s1: 2, s2: 2, s3: 2, s4: 2 })).toBeCloseTo(5, 12);
  });

  it('deBruijnSequence generates exact cyclic length-k^n sequences with every n-tuple once', () => {
    const verifyCyclic = (seq: readonly (number | string)[], k: number, n: number): void => {
      expect(seq.length).toBe(k ** n);
      const seen = new Set<string>();
      for (let i = 0; i < seq.length; i++) {
        let word = '';
        for (let j = 0; j < n; j++) {
          word += String(seq[(i + j) % seq.length]);
        }
        seen.add(word);
      }
      expect(seen.size).toBe(k ** n);
    };

    verifyCyclic(deBruijnSequence(2, 3), 2, 3);
    verifyCyclic(deBruijnSequence(2, 4), 2, 4);
    verifyCyclic(deBruijnSequence(3, 3), 3, 3);

    const strSeq = deBruijnSequence('ab', 3);
    expect(typeof strSeq).toBe('string');
    verifyCyclic([...strSeq], 2, 3);

    const arrSeq = deBruijnSequence(['x', 'y'], 2);
    verifyCyclic(arrSeq, 2, 2);

    expect(deBruijnSequence(2, 0)).toEqual([]);
    expect(deBruijnSequence('ab', 0)).toBe('');
    expect(() => deBruijnSequence(0, 3)).toThrow(RangeError);
    expect(() => deBruijnSequence(2, -1)).toThrow(RangeError);
    expect(() => deBruijnSequence(10, 8)).toThrow(RangeError);
  });

  it('groupings generates Catalan binary, Fuss-Catalan k-ary, and little Schröder mixed groupings', () => {
    for (let n = 1; n <= 6; n++) {
      const items = Array.from({ length: n }, (_, i) => i + 1);
      expect(groupings(items, 2).length).toBe(catalan(n - 1));
    }
    expect(groupings(['a', 'b', 'c'], 2)).toEqual([
      ['a', ['b', 'c']],
      [['a', 'b'], 'c'],
    ]);
    // Custom combiner
    expect(groupings(['a', 'b', 'c'], 2, { combine: (xs) => `(${xs.join('+')})` })).toEqual([
      '(a+(b+c))',
      '((a+b)+c)',
    ]);
    // Ternary Fuss-Catalan: n = 5 => (1/5)*C(6,2) = 3; n = 4 => impossible (0)
    expect(groupings([1, 2, 3, 4, 5], 3).length).toBe(3);
    expect(groupings([1, 2, 3, 4], 3)).toEqual([]);
    // Mixed arities [2, 3, 4, 5] on n=5 => little Schröder number s(5) = 45 (OEIS A001003)
    expect(groupings([1, 2, 3, 4, 5], [2, 3, 4, 5]).length).toBe(45);
    expect(() => groupings([1, 2], 1)).toThrow(RangeError);
    expect(() => groupings('bad' as never)).toThrow(TypeError);
  });

  it('karyTree constructs exact complete k-ary trees', () => {
    const t = karyTree(7, 2);
    expect(t.type).toBe('KaryTree');
    expect(t.vertexCount).toBe(7);
    expect(t.arity).toBe(2);
    expect(t.root).toBe(0);
    expect(t.height).toBe(2);
    expect(t.edges).toEqual([
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
      [2, 5],
      [2, 6],
    ]);
    expect(t.leaves).toEqual([3, 4, 5, 6]);
    expect(t.parent(0)).toBeNull();
    expect(t.parent(5)).toBe(2);
    expect(t.children(1)).toEqual([3, 4]);

    const t3 = karyTree(5, 3);
    expect(t3.edges).toEqual([
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
    ]);
    expect(t3.height).toBe(2);

    const empty = karyTree(0, 2);
    expect(empty.root).toBeNull();
    expect(empty.height).toBe(-1);
    expect(empty.edges).toEqual([]);
    expect(() => karyTree(-1, 2)).toThrow(RangeError);
    expect(() => karyTree(5, 0)).toThrow(RangeError);
  });
});

describe('issue #1663 — FiniteAbelianGroupCount (A000688) & FiniteGroupCount (A000001)', () => {
  it('finiteAbelianGroupCount matches OEIS A000688 oracle', () => {
    for (const tc of oracle.abelianGroupCounts) {
      expect(finiteAbelianGroupCount(tc.n)).toBe(BigInt(tc.count));
      expect(finiteAbelianGroupCount(BigInt(tc.n))).toBe(BigInt(tc.count));
    }
    expect(() => finiteAbelianGroupCount(0)).toThrow(RangeError);
    expect(() => finiteAbelianGroupCount(-4)).toThrow(RangeError);
  });

  it('finiteGroupCount matches OEIS A000001 table and closed-form theorems', () => {
    // Verified OEIS A000001 landmarks
    expect(finiteGroupCount(1)).toBe(1n);
    expect(finiteGroupCount(4)).toBe(2n);
    expect(finiteGroupCount(8)).toBe(5n);
    expect(finiteGroupCount(12)).toBe(5n);
    expect(finiteGroupCount(16)).toBe(14n);
    expect(finiteGroupCount(24)).toBe(15n);
    expect(finiteGroupCount(32)).toBe(51n);
    expect(finiteGroupCount(48)).toBe(52n);
    expect(finiteGroupCount(60)).toBe(13n);
    expect(finiteGroupCount(64)).toBe(267n);
    expect(finiteGroupCount(72)).toBe(50n);
    expect(finiteGroupCount(80)).toBe(52n);
    expect(finiteGroupCount(81)).toBe(15n);
    expect(finiteGroupCount(128)).toBe(2328n);
    expect(finiteGroupCount(256)).toBe(56092n);
    expect(finiteGroupCount(512)).toBe(10494213n);

    // Closed-form theorems beyond table:
    // Prime p = 10007 -> 1; p^2 -> 2; p^3 -> 5; p^4 -> 15; p^5 (3^5 = 243 -> 67, 5^5 = 3125 -> 77)
    expect(finiteGroupCount(10007)).toBe(1n);
    expect(finiteGroupCount(101 * 101)).toBe(2n);
    expect(finiteGroupCount(11 ** 3)).toBe(5n);
    expect(finiteGroupCount(5 ** 4)).toBe(15n);
    expect(finiteGroupCount(243)).toBe(67n);
    expect(finiteGroupCount(3125)).toBe(77n); // 2*5 + 61 + 2*gcd(4,3) + gcd(4,4) = 10 + 61 + 2 + 4 = 77
    // Squarefree Hölder: 210 = 2*3*5*7 -> 12
    expect(finiteGroupCount(210)).toBe(12n);
    // p^2 * q: 147 = 7^2 * 3 -> (3 + 9) / 2 = 6; 171 = 3^2 * 19 (19 = 1 mod 9) -> 5
    expect(finiteGroupCount(147)).toBe(6n);
    expect(finiteGroupCount(171)).toBe(5n);

    expect(() => finiteGroupCount(0)).toThrow(RangeError);
    expect(() => finiteGroupCount(NaN)).toThrow(RangeError);
  });
});

describe('issue #1663 — Discrete algorithms (ClusteringTree, TSP, SubstitutionSystem, Proofs, Crypto)', () => {
  it('clusteringTree matches SciPy 1.18.1 linkage across all 5 linkage methods to 1e-12', () => {
    const methods: ClusteringLinkage[] = ['single', 'complete', 'average', 'ward', 'centroid'];
    for (const linkage of methods) {
      const tree = clusteringTree(oracle.clustering.points, { linkage });
      const expected = oracle.clustering.methods[linkage]!;
      expect(tree.merges.length).toBe(expected.length);
      for (let i = 0; i < expected.length; i++) {
        expect(tree.merges[i]!.clusterA).toBe(expected[i]!.clusterA);
        expect(tree.merges[i]!.clusterB).toBe(expected[i]!.clusterB);
        expect(tree.merges[i]!.size).toBe(expected[i]!.size);
        expect(tree.merges[i]!.distance).toBeCloseTo(expected[i]!.distance, 12);
      }
      // Cutting into 3 clusters recovers the 3 well-separated pairs
      expect(tree.cut(3)).toEqual([
        [0, 1],
        [2, 3],
        [4, 5],
      ]);
    }
    expect(() => clusteringTree([])).toThrow(RangeError);
    expect(() =>
      clusteringTree(
        [
          [1, 2],
          [3, 4],
        ],
        { linkage: 'ward', metric: 'manhattan' }
      )
    ).toThrow(RangeError);
  });

  it('findShortestTour finds exact Held-Karp global optimum and supports distance matrices + 2-opt', () => {
    const res = findShortestTour(oracle.tsp.points);
    expect(res.exact).toBe(true);
    expect(res.length).toBeCloseTo(oracle.tsp.optimalLength, 12);
    expect(res.tour[0]).toBe(0);
    expect(res.tour[res.tour.length - 1]).toBe(0);
    expect(new Set(res.tour).size).toBe(oracle.tsp.points.length);

    // Distance matrix mode (4-cycle with cost 4)
    const dmat = [
      [0, 1, 10, 1],
      [1, 0, 1, 10],
      [10, 1, 0, 1],
      [1, 10, 1, 0],
    ];
    const dmRes = findShortestTour(dmat, { isDistanceMatrix: true });
    expect(dmRes.length).toBe(4);
    expect(dmRes.exact).toBe(true);

    // 2-opt heuristic on a 20-point circle recovers the perimeter closely
    const circle = Array.from({ length: 20 }, (_, i) => [
      Math.cos((2 * Math.PI * i) / 20),
      Math.sin((2 * Math.PI * i) / 20),
    ]);
    const approx = findShortestTour(circle, { method: 'twoOpt' });
    expect(approx.exact).toBe(false);
    const perimeter = 20 * 2 * Math.sin(Math.PI / 20);
    expect(approx.length).toBeCloseTo(perimeter, 6);

    expect(findShortestTour([])).toEqual({ length: 0, tour: [], exact: true });
    expect(findShortestTour([[3, 4]])).toEqual({ length: 0, tour: [0], exact: true });
  });

  it('substitutionSystem generates Thue-Morse, Fibonacci word, 1-D arrays, and 2-D Sierpiński carpet', () => {
    // Thue-Morse (OEIS A010060)
    const tm = substitutionSystem({ '0': '01', '1': '10' }, '0', 4);
    expect(tm).toEqual(['0', '01', '0110', '01101001', '0110100110010110']);

    // Fibonacci word (OEIS A003849)
    const fib = substitutionSystem({ a: 'ab', b: 'a' }, 'a', 5);
    expect(fib).toEqual(['a', 'ab', 'aba', 'abaab', 'abaababa', 'abaababaabaab']);

    // 1-D numeric array
    const arr = substitutionSystem({ '1': [1, 0], '0': [1] }, [1], 3);
    expect(arr[3]).toEqual([1, 0, 1, 1, 0]);

    // 2-D Sierpiński carpet tile substitution
    const carpet = substitutionSystem(
      {
        '1': [
          [1, 1, 1],
          [1, 0, 1],
          [1, 1, 1],
        ],
        '0': [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
      },
      [[1]],
      2
    );
    expect(carpet[1]!.length).toBe(3);
    expect(carpet[2]!.length).toBe(9);
    expect(carpet[2]![4]![4]).toBe(0);
    // Count of 1s in 2nd iteration of Sierpiński carpet is 8^2 = 64
    const onesCount = carpet[2]!.flat().reduce((s, v) => s + v, 0);
    expect(onesCount).toBe(64);
  });

  it('axiomaticTheory and findEquationalProof prove algebraic theorems with verified steps', () => {
    const grp = axiomaticTheory('GroupTheory');
    expect(grp.type).toBe('AxiomaticTheory');
    expect(grp.name).toBe('GroupTheory');
    expect(grp.axioms.length).toBe(5);

    // Custom symbol renaming
    const renamed = axiomaticTheory('MonoidTheory', { mul: 'f', e: 'id' });
    expect(renamed.operators).toEqual({ f: 2, id: 0 });
    expect(renamed.axioms[1]?.equation).toBe('f(id, a) == a');

    // Left cancellation: mul(inv(a), mul(a, b)) == b
    const p1 = findEquationalProof('mul(inv(a), mul(a, b)) == b', grp);
    expect(p1.proved).toBe(true);
    expect(p1.stepCount).toBeGreaterThanOrEqual(2);
    expect(p1.steps[0]?.from).toBe('mul(inv(a), mul(a, b))');
    expect(p1.steps[p1.steps.length - 1]?.to).toBe('b');

    // Double inverse in a group: inv(inv(a)) == a
    const p2 = findEquationalProof('inv(inv(a)) == a', grp);
    expect(p2.proved).toBe(true);
    expect(p2.stepCount).toBeGreaterThan(0);

    // Abelian group rearrangement: mul(a, mul(b, inv(a))) == b
    const ab = axiomaticTheory('AbelianGroupTheory');
    const p3 = findEquationalProof('mul(a, mul(b, inv(a))) == b', ab);
    expect(p3.proved).toBe(true);

    // Lattice absorption idempotence: meet(a, a) == a
    const lat = axiomaticTheory('LatticeTheory');
    const p4 = findEquationalProof('meet(a, a) == a', lat);
    expect(p4.proved).toBe(true);

    // Reflexive trivial proof
    const pTriv = findEquationalProof('a == a', grp);
    expect(pTriv.proved).toBe(true);
    expect(pTriv.stepCount).toBe(0);

    expect(() => axiomaticTheory('UnknownTheory')).toThrow(RangeError);
  });

  it('generateSymmetricKey uses Web Crypto CSPRNG and validates cipher/keySize/ivSize', () => {
    const k256 = generateSymmetricKey();
    expect(k256.type).toBe('SymmetricKey');
    expect(k256.cipher).toBe('AES-GCM');
    expect(k256.keySize).toBe(256);
    expect(k256.key).toBeInstanceOf(Uint8Array);
    expect(k256.key.length).toBe(32);
    expect(k256.initializationVector.length).toBe(12);
    expect(k256.hex).toMatch(/^[0-9a-f]{64}$/);

    const k128 = generateSymmetricKey({ cipher: 'AES-CBC', keySize: 128 });
    expect(k128.key.length).toBe(16);
    expect(k128.initializationVector.length).toBe(16);
    expect(k128.hex.length).toBe(32);

    const kChaCha = generateSymmetricKey({ cipher: 'ChaCha20-Poly1305', keySize: 256 });
    expect(kChaCha.key.length).toBe(32);
    expect(kChaCha.initializationVector.length).toBe(12);

    // Two freshly generated 256-bit keys must differ
    const k2 = generateSymmetricKey();
    expect(k2.hex).not.toBe(k256.hex);

    expect(() => generateSymmetricKey({ cipher: 'ChaCha20-Poly1305', keySize: 128 })).toThrow(
      RangeError
    );
    expect(() => generateSymmetricKey({ keySize: 64 as never })).toThrow(RangeError);
    expect(() => generateSymmetricKey({ ivSize: 0 })).toThrow(RangeError);
  });
});
