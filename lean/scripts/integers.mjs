import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { integerCertificate, toLeanIntegerStatement } from '../src/write/integer.ts';
import { encodeValue } from '../src/write/certificate.ts';
import { replay } from './replay.mjs';

const library = ['IntegerMatrix', 'Prime']
  .map((name) =>
    readFileSync(new URL('../lake/MathTS/Cert/' + name + '.lean', import.meta.url), 'utf8')
  )
  .join('\n');
function verify(statements) {
  return replay(
    statements.map((statement, i) => ({ name: 'cert' + i, statement })),
    () => 'by decide +kernel',
    'set_option Elab.async false\n' + library
  );
}

/** Isolated check of an integer certificate batch, with no external Lean source. */
export function checkIntegers(batch) {
  if (!Array.isArray(batch) || !batch.length || batch.length > 64)
    throw new RangeError('Expected 1 to 64 integer certificates');
  return verify(batch.map(toLeanIntegerStatement));
}

async function examples() {
  const {
    SmithDecomposition,
    HermiteDecomposition,
    smithNormalForm,
    xgcd,
    factorInteger,
    isPrime,
  } = await import('@danielsimonjr/mathts-functions');
  const valid = [];
  const big = 2n ** 200n + 3n;
  for (const a of [
    [],
    [[], []],
    [[0]],
    [[-big]],
    [
      [2, 4, 4],
      [-6, 6, 12],
      [10, -4, -16],
    ],
    [
      [1, 2, 3],
      [2, 4, 6],
    ],
    [
      [0, -1],
      [0, 0],
      [0, 2],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [
      [3, 5, 8, 2],
      [7, -2, 4, 0],
      [9, 1, -2, 6],
      [3, 5, 3, 2],
    ],
  ]) {
    const smith = SmithDecomposition(a);
    valid.push(
      integerCertificate('SmithDecomposition', [a], smith),
      integerCertificate('HermiteDecomposition', [a], HermiteDecomposition(a)),
      integerCertificate('smithNormalForm', [a], smithNormalForm(a), smith)
    );
  }
  for (const [a, b] of [
    [0, 0],
    [0, -5],
    [-35, 15],
    [-big, 17n],
  ]) {
    valid.push(integerCertificate('xgcd', [a, b], xgcd(a, b)));
  }
  for (const n of [0, 1, -1, 360, -12, 131071n, -(2n ** 96n) * 81n]) {
    valid.push(integerCertificate('factorInteger', [n], factorInteger(n)));
  }
  for (const n of [-7, 0, 1, 2, 97, 131071n]) {
    valid.push(integerCertificate('isPrime', [n], isPrime(n)));
  }
  for (const [n, d] of [
    [4, 2],
    [561, 3],
    [2n ** 100n, 2n],
  ]) {
    valid.push(integerCertificate('isPrime', [n], isPrime(n), d));
  }
  const candidate = 18446744069414584321n;
  const factors = [...Array(32).fill(2), 3, 5, 17, 257, 65537];
  // Verify the last factor by a separate step before using it in the final one.
  const leaf = { candidate: 65537, base: 3, factors: Array(16).fill(2) };
  const step = { candidate, base: 7, factors };
  valid.push(integerCertificate('isPrime', [candidate], isPrime(candidate), [leaf, step]));
  const id = [
      [1, 0],
      [0, 1],
    ],
    rankOne = [
      [2, 0],
      [0, 0],
    ],
    broken = [
      [2, 0],
      [0, 3],
    ];
  const smith = SmithDecomposition(rankOne);
  const wrong = integerCertificate('SmithDecomposition', [rankOne], smith);
  wrong.call.result = encodeValue({
    ...smith,
    U: [
      [-1, 0],
      [0, 1],
    ],
  });
  wrong.data.ui = encodeValue([
    [-1, 0],
    [0, 1],
  ]);
  const badV = integerCertificate('SmithDecomposition', [rankOne], smith);
  badV.data.vi = encodeValue([
    [1, 0],
    [0, 2],
  ]);
  const badHermite = (r) => integerCertificate('HermiteDecomposition', [r], { U: id, R: r });
  const invalid = [
    // Base 2 passes the Fermat congruence for 341, but has insufficient order.
    integerCertificate('isPrime', [341], true, [
      { candidate: 341, base: 2, factors: [2, 2, 5, 17] },
    ]),
    integerCertificate('isPrime', [candidate], true, [{ ...step, base: 1 }]),
    integerCertificate('isPrime', [candidate], true, [{ ...step, factors: factors.slice(1) }]),
    integerCertificate('isPrime', [candidate], true, [leaf]),
    integerCertificate('isPrime', [17], true, [{ candidate: 17, base: 3, factors: [4, 4] }]),
    integerCertificate('isPrime', [561], true),
    integerCertificate('isPrime', [7], false, 2),
    integerCertificate('isPrime', [8], false, 8),
    integerCertificate('isPrime', [1], true),
    integerCertificate('factorInteger', [36], [[6, 2]]),
    integerCertificate(
      'factorInteger',
      [12],
      [
        [2, 1],
        [3, 1],
      ]
    ),
    integerCertificate(
      'factorInteger',
      [12],
      [
        [2, 1],
        [2, 1],
        [3, 1],
      ]
    ),
    integerCertificate(
      'factorInteger',
      [6],
      [
        [3, 1],
        [2, 1],
      ]
    ),
    integerCertificate(
      'factorInteger',
      [-6],
      [
        [2, 1],
        [3, 1],
      ]
    ),
    integerCertificate('factorInteger', [1], [[2, 0]]),
    integerCertificate('factorInteger', [0], [[0, 2]]),
    integerCertificate('factorInteger', [-1], [[-1, 3]]),
    wrong,
    badV,
    integerCertificate('SmithDecomposition', [broken], { U: id, V: id, S: broken }),
    integerCertificate('SmithDecomposition', [rankOne], { U: id, V: [[1]], S: rankOne }),
    integerCertificate('smithNormalForm', [rankOne], { D: rankOne, invariants: [2, 1] }, smith),
    integerCertificate('smithNormalForm', [rankOne], { D: rankOne, invariants: [2] }, smith),
    badHermite([
      [0, 0],
      [0, 1],
    ]),
    badHermite([
      [0, 1],
      [1, 0],
    ]),
    badHermite([
      [1, 2],
      [0, 2],
    ]),
    badHermite([
      [1, -1],
      [0, 2],
    ]),
    badHermite([
      [-1, 0],
      [0, 1],
    ]),
    integerCertificate('xgcd', [4, 2], [4, 1, 0]),
    integerCertificate('xgcd', [4, 2], [2, 0, 2]),
  ];
  // Demand a separate proof of falsity for each corruption, even if one
  // invalid statement would already cause its entire positive batch to fail.
  const checks = JSON.parse(JSON.stringify(valid)).map(toLeanIntegerStatement);
  const negatives = invalid.map((c) => toLeanIntegerStatement(c).replace(/ = true$/, ' = false'));
  assert.equal(verify([...checks, ...negatives]), 'proved');
  assert.equal(checkIntegers([wrong]), 'not proved');
  console.log('Verified ' + valid.length + ' integer calls and ' + invalid.length + ' rejections.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) await examples();
  else {
    const text = readFileSync(process.argv[2], 'utf8');
    if (text.length > 4_000_000) throw new RangeError('Oversized certificate batch');
    const status = checkIntegers(JSON.parse(text));
    console.log(status);
    if (status !== 'proved') process.exitCode = 1;
  }
}
