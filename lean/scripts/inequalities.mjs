import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  isAlways,
  ForAll,
  Reduce,
  assume,
  clearAssumptions,
  isolateRealRoots,
  PolynomialSumOfSquaresList,
} from '@danielsimonjr/mathts-functions';
import { rationalSquares } from '../../functions/src/cas/polynomial-algebra/sum-of-squares.ts';
import { encodeValue } from '../src/write/certificate.ts';
import { toLeanInequality } from '../src/write/inequality.ts';
import { toLeanEndpointEvidence } from '../src/write/endpoints.ts';
import { replay } from './replay.mjs';

const library = readFileSync(
  new URL('../lake/MathTS/Cert/Inequality.lean', import.meta.url),
  'utf8'
);

function check(items) {
  return replay(
    items.map((x, i) => ({ ...x, name: 'cert' + i })),
    (item) => item.solution,
    'set_option Elab.async false\n' + library
  );
}

/** Replay a supported inequality witness or report that no certificate was supplied. */
export function checkInequality(raw) {
  const item = toLeanInequality(raw);
  return item ? check([item]) : 'no certificate';
}

/** An unsuccessful search cannot refute nonnegativity. */
export function squareEvidence(poly, shift) {
  try {
    const rows = rationalSquares(
      shift ? '(' + poly + ')-' + shift.numerator + '/' + shift.denominator : poly
    );
    return rows === null ? null : encodeValue(shift ? { shift, rows } : { rows });
  } catch (e) {
    if (e instanceof RangeError) return null;
    throw e;
  }
}

function examples() {
  const items = [];
  const options = { unknown: 'error' };
  function add(fn, args, result, data, witness = {}) {
    const cert = { version: 1, kind: 'inequality', call: { fn, args, result }, data, witness };
    const item = toLeanInequality(JSON.parse(JSON.stringify(cert)));
    assert.ok(item, JSON.stringify(cert));
    items.push(item);
    return cert;
  }
  function always(poly, shift) {
    const s = poly + (shift ? ' > 0' : ' >= 0');
    return add('isAlways', [s, options], isAlways(s, options), squareEvidence(poly, shift));
  }
  const p = 'x^2 + 2*x*y + 3*y^2';
  assert.deepEqual(PolynomialSumOfSquaresList(p), ['x + y', 'sqrt(2)*y']);
  const example = always(p);
  always('x^2 + 1', { numerator: 1n, denominator: 1n });
  always('x^2/2');
  always('x^2 + 3/2', { numerator: 3n, denominator: 2n });
  assert.equal(squareEvidence('x^2 - 1'), null);
  assert.equal(squareEvidence('x^4*y^2+x^2*y^4-3*x^2*y^2+1'), null);
  const formula = 'x^2 >= 0';
  add('ForAll', [['x'], formula], ForAll(['x'], formula), squareEvidence('x^2'));
  add('Reduce', [formula, 'x'], Reduce(formula, 'x'), squareEvidence('x^2'));
  const negative = 'x^2 - 1 >= 0';
  add('isAlways', [negative, options], isAlways(negative, options), {}, { x: '1/2' });
  const irrational = '(x^2-2)^2 > 0';
  const undecided = {
    version: 1,
    kind: 'inequality',
    call: { fn: 'isAlways', args: [irrational, options], result: isAlways(irrational, options) },
    data: {},
    witness: { x: '7/5' },
  };
  assert.equal(checkInequality(undecided), 'no certificate');
  const guarded = 'x*y + x > 0';
  try {
    assume('x', 'positive');
    assume('y', 'positive');
    add('isAlways', [guarded, options], isAlways(guarded, options), { positive: ['x', 'y'] });
  } finally {
    clearAssumptions();
  }

  for (const p of [
    [1, -2, 1],
    [-2, 0, 1],
    [-1, 0, 1],
    [0, 0, 1],
  ]) {
    for (const interval of isolateRealRoots(p)) {
      const evidence = toLeanEndpointEvidence(p, interval);
      assert.ok(evidence);
      items.push(evidence);
    }
  }
  items.push(toLeanEndpointEvidence([1, -2, 1], [0, 1]));
  assert.equal(toLeanEndpointEvidence([1, -2, 1], [1, 2]), null);
  const [wide] = isolateRealRoots([-1, 0, 1], { minWidth: 10 });
  assert.equal(toLeanEndpointEvidence([-1, 0, 1], wide), null);
  assert.equal(check(items), 'proved');
  example.data.rows[1].numerator = encodeValue(3n);
  assert.equal(checkInequality(example), 'not proved');
  console.log(
    'Verified ' +
      items.length +
      ' rational inequalities and endpoint certificates, rejected a wrong weight.'
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2]) {
    const raw = readFileSync(process.argv[2], 'utf8');
    if (raw.length > 4_000_000) throw new RangeError('Certificate size limit');
    const status = checkInequality(JSON.parse(raw));
    console.log(status);
    if (status !== 'proved') process.exitCode = 1;
  } else examples();
}
