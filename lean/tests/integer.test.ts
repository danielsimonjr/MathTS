import { describe, it, expect } from 'vitest';
import { integerCertificate, toLeanIntegerStatement } from '../src/write/integer.js';
import { decodeValue } from '../src/write/certificate.js';

const a = [
  [1, 2],
  [0, -1],
];
const decomposition = {
  U: [
    [1, 2],
    [0, -1],
  ],
  S: [
    [1, 0],
    [0, 1],
  ],
  V: [
    [1, 0],
    [0, 1],
  ],
};

describe('integer certificates', () => {
  it('builds exact signed inverse witnesses and regenerates from JSON', () => {
    const cert = integerCertificate('SmithDecomposition', [a], decomposition);
    const json = JSON.parse(JSON.stringify(cert));
    expect(decodeValue(json.data)).toEqual({
      ui: [
        [1n, 2n],
        [0n, -1n],
      ],
      vi: [
        [1n, 0n],
        [0n, 1n],
      ],
    });
    expect(toLeanIntegerStatement(json)).toContain('smith [[1,2],[0,-1]]');
  });
  it('retains a padded diagonal and all wrapper witnesses', () => {
    const rankOne = [
      [1, 0],
      [0, 0],
    ];
    const result = { D: rankOne, invariants: [1, 0] };
    const cert = integerCertificate('smithNormalForm', [rankOne], result, {
      U: decomposition.V,
      S: rankOne,
      V: decomposition.V,
    });
    expect(toLeanIntegerStatement(cert)).toContain('[[1,0],[0,0]] [1,0] = true');
    expect(() => integerCertificate('smithNormalForm', [rankOne], result)).toThrow();
  });
  it('rejects singular transformations and nonintegral entries', () => {
    expect(() =>
      integerCertificate('SmithDecomposition', [a], {
        ...decomposition,
        V: [
          [1, 1],
          [1, 1],
        ],
      })
    ).toThrow();
    expect(() =>
      integerCertificate('HermiteDecomposition', [a], {
        U: [
          [2, 0],
          [0, 1],
        ],
        R: a,
      })
    ).toThrow();
    for (const entry of [0.1, NaN, Infinity, 2 ** 54, 1n << 256n, '0; #eval 1']) {
      expect(() =>
        integerCertificate('HermiteDecomposition', [[[entry]]], { U: [[1]], R: [[0]] })
      ).toThrow();
    }
  });
  it('checks shape and the input size limit', () => {
    for (const matrix of [[[1], [1, 2]], [[1, 2, 3, 4, 5]], [[], [], [], [], []]])
      expect(() => integerCertificate('SmithDecomposition', [matrix], decomposition)).toThrow();
  });
  it('preserves bigint Bézout data and rejects injected fields', () => {
    const n = 2n ** 200n + 3n;
    const cert = integerCertificate('xgcd', [-n, 0n], [n, -1n, 0n]);
    expect(toLeanIntegerStatement(cert)).toContain('bezout (-' + n + ') (0) (' + n + ') (-1) (0)');
    expect(() => toLeanIntegerStatement({ ...cert, data: { statement: 'True' } })).toThrow();
    expect(() => toLeanIntegerStatement({ ...cert, witness: { proof: 'trivial' } })).toThrow();
    expect(() =>
      toLeanIntegerStatement({ ...cert, call: { ...cert.call, fn: 'unknown' } })
    ).toThrow();
    expect(() => integerCertificate('xgcd', [1, 1], [1, 0])).toThrow();
  });
});

describe('prime and factor list certificates', () => {
  it('records explicit proper-divisor witnesses and the n < 2 branch', () => {
    const n = 2n ** 110n;
    const cert = integerCertificate('isPrime', [n], false, 2n);
    expect(toLeanIntegerStatement(JSON.parse(JSON.stringify(cert)))).toContain(
      'answer (' + n + ') false 2'
    );
    expect(toLeanIntegerStatement(integerCertificate('isPrime', [-3], false))).toContain(
      'answer (-3) false 0'
    );
    expect(() => integerCertificate('isPrime', [9], false)).toThrow();
    expect(() => integerCertificate('isPrime', [9], false, -3)).toThrow();
    expect(() => integerCertificate('isPrime', [7], 'true')).toThrow();
    expect(() => integerCertificate('isPrime', [131073n], true)).toThrow();
  });

  it('keeps exact integer signs and exponents through JSON serialization', () => {
    const cert = integerCertificate(
      'factorInteger',
      [-(2n ** 100n)],
      [
        [-1n, 1],
        [2n, 100],
      ]
    );
    const statement = toLeanIntegerStatement(JSON.parse(JSON.stringify(cert)));
    expect(statement).toContain('factorization (' + -(2n ** 100n) + ') [((-1),1),((2),100)]');
    for (const n of [-1, 0, 1]) {
      expect(toLeanIntegerStatement(integerCertificate('factorInteger', [n], [[n, 1]]))).toContain(
        '[((' + n + '),1)]'
      );
    }
  });

  it('rejects denominator factors, oversized terms and malformed pairs before replay', () => {
    for (const bad of [
      [],
      [[2]],
      [[2, 1, 2]],
      [[2, -1]],
      [[2, 257]],
      [[131073, 1]],
      [['2', 2]],
      [[2, 0.5]],
    ]) {
      expect(() => integerCertificate('factorInteger', [4], bad)).toThrow();
    }
    expect(() => integerCertificate('factorInteger', [4], Array(33).fill([2, 1]))).toThrow();
    expect(() =>
      integerCertificate(
        'factorInteger',
        [4],
        [
          [2, 255],
          [3, 255],
        ]
      )
    ).toThrow();
    expect(() => integerCertificate('factorInteger', [0.5], [[2, -1]])).toThrow();
  });
});

describe('Pratt primality certificates', () => {
  const candidate = 18446744069414584321n;
  const step = { candidate, base: 7, factors: [...Array(32).fill(2), 3, 5, 17, 257, 65537] };
  const make = (evidence: unknown) => integerCertificate('isPrime', [candidate], true, evidence);
  it('preserves a bigint target, the ordered subproofs and repeated factors through JSON', () => {
    const cert = make([{ candidate: 65537, base: 3, factors: Array(16).fill(2) }, step]);
    const text = toLeanIntegerStatement(JSON.parse(JSON.stringify(cert)));
    expect(text).toContain('pratt (18446744069414584321) [⟨65537,3,');
    expect(text).toContain('⟨18446744069414584321,7,[' + step.factors.join(',') + ']⟩]');
  });
  it('requires bounded structured evidence for large prime answers even after decoding', () => {
    expect(() => make(undefined)).toThrow('Pratt evidence');
    for (const invalid of [
      [],
      Array(17).fill(step),
      [1],
      [{ ...step, proof: 'sorry' }],
      [{ ...step, base: 0 }],
      [{ ...step, base: candidate }],
      [{ ...step, candidate: -3 }],
      [{ ...step, factors: [1] }],
      [{ ...step, factors: [candidate] }],
      [{ ...step, factors: '2' }],
      [{ ...step, factors: Array(256).fill(2) }],
      Array(3).fill({ ...step, factors: Array(200).fill(2) }),
    ])
      expect(() => make(invalid)).toThrow();
    const cert = make([step]);
    expect(() => toLeanIntegerStatement({ ...cert, data: { steps: [] } })).toThrow('Pratt steps');
    expect(() =>
      toLeanIntegerStatement({ ...cert, data: { steps: [], proof: 'sorry' } })
    ).toThrow();
  });
});
