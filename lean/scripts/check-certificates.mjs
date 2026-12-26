import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from '@danielsimonjr/mathts-functions';
import { decodeValue, readCertificate } from '../src/write/certificate.ts';
import { toLeanTerm } from '../src/write/export.ts';
import { checkJointWitness, evaluateRational } from '../src/write/witness.ts';
import { replay } from './replay.mjs';

function prepare(raw, index) {
  const { kind, call, witness } = readCertificate(raw);
  if (
    kind !== 'polynomial-identity' ||
    !['expand', 'factor', 'casExpand', 'casFactor'].includes(call.fn) ||
    call.args.length !== 1
  )
    throw new TypeError('Unsupported call');
  const nodes = [call.args[0], call.result].map((value) => {
    const source = decodeValue(value);
    if (typeof source !== 'string' || source.length > 4096)
      throw new TypeError('Expected expression');
    return parse(source);
  });
  // One traversal allocates the same binder for matching variables on both sides.
  const difference = { type: 'OperatorNode', fn: 'subtract', op: '-', args: nodes };
  const { term, variables, nonzero } = toLeanTerm(difference, { type: 'Rat', decimals: 'exact' });
  if (!checkJointWitness(nodes, witness)) return { index, status: 'unresolved hypotheses' };
  const binders = variables.map((v) => '(' + v.lean + ' : Rat)');
  const guards = nonzero.map((s, i) => '(h' + i + ' : ' + s + ' ≠ (0 : Rat))');
  const statement = [...binders, ...guards, ':', term, '= (0 : Rat)'].join(' ');
  return { index, name: 'cert' + index, statement, variables, difference, witness };
}

function sample(item) {
  let seed = 3029;
  for (let i = 0; i < 32; i++) {
    const point = Object.fromEntries(
      item.variables.map(({ name }) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return [
          name,
          i === 0 && Object.hasOwn(item.witness, name)
            ? item.witness[name]
            : String((seed % 19) - 9),
        ];
      })
    );
    try {
      if (evaluateRational(item.difference, point).numerator !== 0n) return point;
    } catch {
      /* A point outside the domain provides no evidence. */
    }
  }
  return null;
}

/** Check independent batches. Split failed batches so one bad proof cannot mask the others. */
export function checkBatch(batch, verify = replay) {
  if (!Array.isArray(batch) || !batch.length || batch.length > 1024)
    throw new RangeError('Expected 1 to 1024 certificates');
  const results = [];
  const pending = [];
  for (const [index, raw] of batch.entries()) {
    try {
      const item = prepare(raw, index);
      if (item.status) results[index] = item;
      else pending.push(item);
    } catch {
      results[index] = { index, status: 'unsupported' };
    }
  }
  function run(items) {
    if (!items.length) return;
    const status = verify(items);
    if (status === 'not proved' && items.length > 1) {
      const middle = Math.floor(items.length / 2);
      run(items.slice(0, middle));
      run(items.slice(middle));
      return;
    }
    for (const item of items) {
      const { index } = item;
      results[index] = { index, status };
      if (status === 'not proved') {
        const point = sample(item);
        results[index].search = point ? { counterexample: point } : 'no counterexample found';
      }
    }
  }
  run(pending);
  return results;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = readFileSync(process.argv[2] ?? 0, 'utf8');
  if (input.length > 4_000_000) throw new RangeError('Certificate input too large');
  const results = checkBatch(JSON.parse(input));
  console.log(JSON.stringify(results));
  if (results.some((r) => r.status !== 'proved')) process.exitCode = 1;
}
