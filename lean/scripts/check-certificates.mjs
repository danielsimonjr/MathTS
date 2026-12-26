import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from '@danielsimonjr/mathts-functions';
import { decodeValue, readCertificate } from '../src/write/certificate.ts';
import { toLeanTerm } from '../src/write/export.ts';
import { checkJointWitness, evaluateRational } from '../src/write/witness.ts';
import { polynomialOperation } from '../src/write/ideal.ts';
import { replay } from './replay.mjs';

function expression(source) {
  if (typeof source !== 'string' || source.length > 4096)
    throw new TypeError('Expected expression');
  return parse(source);
}

function combine(fn, op, a, b) {
  return { type: 'OperatorNode', fn, op, args: [a, b] };
}

function resultNode(fn, result) {
  if (fn !== 'FactorList' && fn !== 'partialFractionElements') return expression(result);
  if (!Array.isArray(result) || !result.length || result.length > 32)
    throw new TypeError('Expected a nonempty bounded list');
  if (fn === 'partialFractionElements')
    return result.map(expression).reduce((a, b) => combine('add', '+', a, b));
  return result
    .map((pair, i) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !Number.isSafeInteger(pair[1]) ||
        pair[1] < 1 ||
        pair[1] > 24 ||
        (i === 0 && pair[1] !== 1)
      )
        throw new TypeError('Expected factor and positive multiplicity');
      const node = expression(pair[0]);
      if (i === 0 && toLeanTerm(node, { type: 'Rat', decimals: 'exact' }).variables.length)
        throw new TypeError('Expected constant content');
      return combine('pow', '^', node, { type: 'ConstantNode', value: pair[1] });
    })
    .reduce((a, b) => combine('multiply', '*', a, b));
}

function prepared(index, goal, variables, nonzero) {
  const binders = variables.map((v) => '(' + v.lean + ' : Rat)');
  const guards = nonzero.map((s, i) => '(h' + i + ' : ' + s + ' ≠ (0 : Rat))');
  const statement = [...binders, ...guards, ':', goal].join(' ');
  return { index, name: 'cert' + index, statement, variables, nonzero, goal };
}

function prepare(raw, index) {
  const { kind, call, witness, data } = readCertificate(raw);
  if (kind !== 'polynomial-identity' || data !== undefined) throw new TypeError('Unsupported call');
  const args = call.args.map(decodeValue),
    result = decodeValue(call.result);
  if (call.fn === 'integrate' || call.fn === 'Resultant') {
    const { goal, variables, nonzero } = polynomialOperation(call.fn, args, result);
    return prepared(index, goal, variables, nonzero);
  }
  const hasVariable = [
    'FactorSquareFree',
    'apart',
    'ApartSquareFree',
    'partialFractionElements',
  ].includes(call.fn);
  if (
    !hasVariable &&
    !['expand', 'factor', 'casExpand', 'casFactor', 'Factor', 'FactorList', 'simplify'].includes(
      call.fn
    )
  )
    throw new TypeError('Unsupported identity');
  if (
    args.length !== 1 &&
    !(
      hasVariable &&
      args.length === 2 &&
      typeof args[1] === 'string' &&
      /^[A-Za-z_][A-Za-z0-9_]*$/.test(args[1])
    )
  )
    throw new TypeError('Unsupported options');
  const nodes = [expression(args[0]), resultNode(call.fn, result)];
  const difference = combine('subtract', '-', ...nodes);
  const { term, variables, nonzero } = toLeanTerm(difference, { type: 'Rat', decimals: 'exact' });
  if (!checkJointWitness(nodes, witness)) return { index, status: 'unresolved hypotheses' };
  return { ...prepared(index, term + ' = (0 : Rat)', variables, nonzero), difference, witness };
}

/**
 * Prepare a fixed corpus in one isolated job, including one explicit point
 * refuting each planted corruption. Keep the proof selection internal.
 */
export function prepareCorpus(records, controls) {
  if (!records.length || !controls.length || records.length + controls.length > 1024)
    throw new RangeError('Invalid polynomial corpus');
  const items = records.map((raw, index) => {
    const item = prepare(raw, index);
    if (item.status) throw new Error('Unresolved guards at index ' + index);
    return item;
  });
  const negatives = controls.map((raw, i) => {
    const item = prepare(raw, records.length + i);
    if (item.status) throw new Error('Corruption has unresolved guards');
    const binders = item.variables.map((v, i) => 'let ' + v.lean + ' : Rat := ' + (i + 2) + '; ');
    const violation = [...item.nonzero.map((x) => x + ' ≠ 0'), '¬ (' + item.goal + ')'].join(' ∧ ');
    return { name: item.name, statement: ': ' + binders.join('') + violation, negative: true };
  });
  return {
    items: [...items, ...negatives],
    emit: (item) => (item.negative ? 'by decide +kernel' : 'by grind'),
  };
}

/** Replay positive claims and explicit counterexamples together in the isolated comparator. */
export function checkCorpus(records, controls) {
  const { items, emit } = prepareCorpus(records, controls);
  return replay(items, emit, 'set_option Elab.async false');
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
      if (status === 'not proved' && item.difference) {
        const point = sample(item);
        results[index].search = point ? { counterexample: point } : 'no counterexample found';
      }
    }
  }
  run(pending);
  return results;
}
/** Read a certificate batch from a file or stdin and return the CLI exit code. */
export function runCLI(path, write = console.log) {
  const input = readFileSync(path ?? 0, 'utf8');
  if (input.length > 4_000_000) throw new RangeError('Certificate input too large');
  const results = checkBatch(JSON.parse(input));
  write(JSON.stringify(results));
  return results.some((r) => r.status !== 'proved') ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = runCLI(process.argv[2]);
