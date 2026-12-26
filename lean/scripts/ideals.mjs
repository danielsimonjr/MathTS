import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import {
  PolynomialGCD,
  PolynomialExtendedGCD,
  PolynomialReduce,
  polynomialReduce,
  GroebnerBasis,
} from '@danielsimonjr/mathts-functions';
import { toLeanIdeal } from '../src/write/ideal.ts';
import { replay } from './replay.mjs';

/** Replay a bounded batch of polynomial reduction and ideal membership certificates. */
export function checkIdeals(records) {
  if (!Array.isArray(records) || !records.length || records.length > 128)
    throw new RangeError('Expected 1 to 128 ideal certificates');
  const items = records.map((record, i) => ({ ...toLeanIdeal(record), name: 'cert' + i }));
  const status = replay(items, () => 'by grind', 'set_option Elab.async false');
  return {
    status,
    claims: items.map(({ variables, order, claim, identities }) => ({
      variables,
      order,
      claim,
      identities,
    })),
  };
}

function examples() {
  const calls = {
    PolynomialGCD,
    PolynomialExtendedGCD,
    PolynomialReduce,
    polynomialReduce,
    GroebnerBasis,
  };
  const records = [];
  function record(fn, ...args) {
    const value = {
      version: 1,
      kind: 'polynomial-ideal',
      call: { fn, args, result: calls[fn](...args) },
      witness: {},
    };
    records.push(value);
    return value;
  }
  const vars = ['x', 'y'];
  for (const [a, b] of [
    ['x^2-1', '(x-1)^2'],
    ['2*x^2 - 2', '4*x+4'],
    ['0', '0'],
    ['-10', '5'],
    ['2*x^5-2*x', '(x^2-1)^2'],
  ]) {
    record('PolynomialGCD', a, b);
    record('PolynomialExtendedGCD', a, b, 'x');
  }
  record('PolynomialGCD', 'x*y-x', 'y^2-1');
  record('PolynomialReduce', 'x^3+y^3', ['x+y^2'], vars);
  record('polynomialReduce', 'x^3+y^3', ['x+y^2'], vars);
  for (const monomialOrder of ['lex', 'grlex', 'grevlex']) {
    record('PolynomialReduce', 'x^2*y + x*y^2 + y^2', ['x*y - 1', 'y^2 - 1'], vars, {
      monomialOrder,
    });
    record('GroebnerBasis', ['x^2-y', 'x*y-1'], vars, { monomialOrder });
  }
  record('GroebnerBasis', ['x+y', 'x-y'], vars);
  record('GroebnerBasis', ['x*y', 'z*y'], ['z', 'y', 'x']);
  record('PolynomialReduce', 'x^9 + y^5/2 + 1000000000001*z', ['x^2-y', 'y^2-z'], ['x', 'y', 'z']);
  const weekly = process.env.GITHUB_EVENT_NAME === 'schedule';
  let seed = weekly ? Number(new Date().toISOString().slice(0, 10).replaceAll('-', '')) : 3030;
  console.error('Ideal certificate seed', seed);
  const draw = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % 13) - 6;
  for (let i = 0; i < (weekly ? 24 : 3); i++) {
    const a = draw(),
      b = draw();
    record('PolynomialExtendedGCD', '(x+(' + a + '))*(x-1)', '(x+(' + b + '))*(x-1)', 'x');
    record('PolynomialReduce', 'x^3+(' + a + ')*y^2+(' + b + ')', ['x-y', 'y^2-1'], vars);
  }
  const start = Date.now();
  const { status, claims } = checkIdeals(records);
  assert.equal(status, 'proved');
  console.error(
    'Verified ' +
      records.length +
      ' calls and ' +
      claims.reduce((n, r) => n + r.identities, 0) +
      ' identities in ' +
      (Date.now() - start) +
      ' ms.'
  );
  const bad = {
    version: 1,
    kind: 'polynomial-ideal',
    call: { fn: 'PolynomialReduce', args: ['x^2', ['x'], 'x'], result: [['x'], '1'] },
    witness: {},
  };
  assert.equal(checkIdeals([bad]).status, 'not proved');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2]) {
    const text = readFileSync(process.argv[2], 'utf8');
    if (text.length > 4_000_000) throw new RangeError('Oversized ideal certificate batch');
    const result = checkIdeals(JSON.parse(text));
    console.log(JSON.stringify(result));
    if (result.status !== 'proved') process.exitCode = 1;
  } else examples();
}
