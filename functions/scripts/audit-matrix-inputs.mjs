/** Compare public numeric Array fixtures with boxed Matrix calls and expressions (#1873).
 * Run after building from the repository root: bun functions/scripts/audit-matrix-inputs.mjs
 */
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { isDeepStrictEqual } from 'node:util';
import * as math from '../dist/index.js';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { CALLS } from '../tests/fixtures/public-api-calls.ts';

function numericArray(x) {
  return Array.isArray(x) && x.every((v) => Number.isFinite(v) || numericArray(v));
}

// Options are passed intact, exactly as in a scoped expression call.
function scalarOptions(x) {
  return (
    x != null &&
    Object.getPrototypeOf(x) === Object.prototype &&
    Object.values(x).every((v) => v === null || ['string', 'number', 'boolean'].includes(typeof v))
  );
}

// Sparse storage has two dimensions. Keep rank-one operands dense so a sparse-table
// check preserves the rank of every operand in the corresponding Array call.
function numericTable(x) {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    x.every((row) => Array.isArray(row) && row.every(Number.isFinite))
  );
}

function usable(args, includeOptions, tableStorage) {
  return (
    args.some(tableStorage ? numericTable : numericArray) &&
    args.every(
      (x) =>
        numericArray(x) ||
        Number.isFinite(x) ||
        typeof x === 'function' ||
        typeof x === 'boolean' ||
        typeof x === 'string' ||
        (includeOptions && scalarOptions(x))
    )
  );
}

function arrayForm(x) {
  if (typeof x?.toArray === 'function') return x.toArray();
  return Array.isArray(x) ? x.map(arrayForm) : x;
}

function observed(name, value) {
  if (name === 'glm')
    return {
      coefficients: value.coefficients,
      fittedValues: value.fittedValues,
      deviance: value.deviance,
      prediction: value.predict([[2.5]]),
    };
  if (name === 'gaussianKDE')
    return { bandwidth: value.bandwidth, densities: value.evaluate([-1, 0, 1]) };
  if (name === 'gpRegression' || name === 'gaussianProcessRegression')
    return { likelihood: value.logMarginalLikelihood, prediction: value.predict([[0.5], [1.5]]) };
  if (name === 'logisticRegression')
    return {
      coefficients: value.coefficients,
      intercept: value.intercept,
      probabilities: value.predictProba([[0.5], [1.5]]),
      labels: value.predict([[0.5], [1.5]]),
    };
  return arrayForm(value);
}

async function classify(name, expected, invoke, storage) {
  try {
    const value = await invoke();
    if (
      storage &&
      Array.isArray(expected) &&
      typeof value?.toArray === 'function' &&
      (value.constructor !== storage.constructor || value.type !== storage.type)
    )
      return 'different matrix storage';
    const actual = observed(name, value);
    const reference = observed(name, expected);
    if (!isDeepStrictEqual(actual, reference)) {
      if (
        typeof value?.toArray === 'function' &&
        Array.isArray(reference) &&
        reference.length > 0 &&
        reference.every((x) => typeof x === 'number') &&
        isDeepStrictEqual(
          actual,
          reference.map((x) => [x])
        )
      )
        return 'column vector';
      return 'different value';
    }
    if (Array.isArray(expected) && Array.isArray(value)) return 'array';
    return 'match';
  } catch (error) {
    return String(error?.message).includes('Undefined function') ? 'missing name' : 'throws';
  }
}

async function check({ name, fixtureIndex, tableStorage }) {
  const args = CALLS[name][fixtureIndex];
  // Each worker loads its own fixtures. Clone mutable arguments for each call and
  // retain callable arguments, which cannot cross a worker's structured-clone boundary.
  const freshArgs = () =>
    args.map((arg) => (typeof arg === 'function' ? arg : structuredClone(arg)));
  const expected = await math[name](...freshArgs());
  if (
    expected == null ||
    typeof expected === 'function' ||
    (typeof expected === 'number' && !Number.isFinite(expected))
  )
    return ['invalid reference'];
  const boxed = () =>
    freshArgs().map((x) => {
      if (tableStorage && numericTable(x)) {
        if (tableStorage === 'boxed-sparse') return math.sparse(x);
        const dense = DenseMatrix.fromArray(x);
        return tableStorage === 'native-dense' ? dense : SparseMatrix.fromDense(dense);
      }
      return numericArray(x) ? math.matrix(x) : x;
    });
  const directArgs = boxed();
  // Mixed storage can follow the role of an operand. With homogeneous tables a
  // matrix-valued result can be checked against the operand representation directly.
  const storage = args.filter(Array.isArray).every(numericTable)
    ? directArgs[args.findIndex(numericTable)]
    : undefined;
  parentPort.postMessage('direct');
  const direct = await classify(name, expected, () => math[name](...directArgs), storage);
  const names = args.map((_, i) => 'arg' + i);
  parentPort.postMessage('expression');
  const expression = await classify(
    name,
    expected,
    () => {
      const scope = Object.fromEntries(boxed().map((v, i) => [names[i], v]));
      const source = name + '(' + names.join(',') + ')';
      if (name === 'chiSquareTest' || name === 'shapiroWilkTest') {
        // The default evaluator rejects Promise results for arrays and matrices.
        // Trusted expressions return the Promise, whose numerical value is compared below.
        for (const operands of [args, directArgs]) {
          const input = Object.fromEntries(operands.map((v, i) => [names[i], v]));
          let refused = false;
          try {
            math.evaluate(source, input);
          } catch (error) {
            if (!String(error?.message).includes('cannot return a host object')) throw error;
            refused = true;
          }
          if (!refused) throw new Error('Expected the sandbox to reject the Promise result');
        }
        return math.evaluate(source, scope, { unsafe: true });
      }
      return math.evaluate(source, scope);
    },
    storage
  );
  return [direct, expression];
}

async function startWorker() {
  const worker = new Worker(new URL(import.meta.url));
  await new Promise((resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
  });
  return worker;
}

// Public results that are lists of groups, vertex IDs, modes, comparisons or matrices.
const listResults = new Set([
  'connectedComponents',
  'louvainCommunities',
  'maxClique',
  'mode',
  'tukeyHSD',
  'wavedec',
  'wishartSample',
]);

function matchesContract(name, result) {
  return (
    result?.length === 2 &&
    result.every(
      (kind) =>
        kind === 'match' || kind === 'column vector' || (kind === 'array' && listResults.has(name))
    )
  );
}

async function run(includeTyped, includeOptions, timeoutMs, verify, tableStorage) {
  const verified = new Set();
  let worker = await startWorker();
  try {
    console.log('function\tdirect\texpression');
    for (const [name, fn] of Object.entries(math).sort(([a], [b]) => a.localeCompare(b))) {
      if (typeof fn !== 'function' || (!includeTyped && fn.signatures) || /^[A-Z]/.test(name))
        continue;
      const fixtureIndex = CALLS[name]?.findIndex((args) =>
        usable(args, includeOptions, tableStorage)
      );
      if (fixtureIndex === undefined || fixtureIndex < 0) continue;
      const result = await new Promise((resolve) => {
        const receive = (value) => {
          if (value === 'direct' || value === 'expression') {
            timer.refresh();
            return;
          }
          clearTimeout(timer);
          worker.off('message', receive);
          resolve(value);
        };
        const timer = setTimeout(() => {
          worker.off('message', receive);
          resolve(null);
        }, timeoutMs);
        worker.on('message', receive);
        worker.postMessage({ name, fixtureIndex, tableStorage });
      });
      console.log([name, ...(result ?? ['timeout'])].join('\t'));
      if (verify && !matchesContract(name, result)) process.exitCode = 1;
      verified.add(name);
      if (result === null) {
        await worker.terminate();
        worker = await startWorker();
      }
    }
    if (verify) {
      for (const [name, calls] of Object.entries(CALLS)) {
        if (/^[A-Z]/.test(name) || !calls.some((args) => usable(args, true, tableStorage)))
          continue;
        if (!verified.has(name)) {
          console.error(name + ' was not exercised through the public exports');
          process.exitCode = 1;
        }
      }
    }
  } finally {
    await worker.terminate();
  }
}

if (isMainThread) {
  const option = process.argv.slice(2).find((arg) => arg.startsWith('--timeout-ms='));
  const timeoutMs = option === undefined ? 5000 : Number(option.slice('--timeout-ms='.length));
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2 ** 31 - 1)
    throw new RangeError('--timeout-ms must be an integer between 1 and 2147483647');
  const verify = process.argv.includes('--check');
  const storage = process.argv
    .slice(2)
    .find((arg) => arg.startsWith('--table-storage='))
    ?.split('=')[1];
  if (storage !== undefined && !['boxed-sparse', 'native-dense', 'native-sparse'].includes(storage))
    throw new RangeError('--table-storage must be boxed-sparse, native-dense or native-sparse');
  await run(
    verify || process.argv.includes('--include-typed'),
    verify || process.argv.includes('--include-options'),
    timeoutMs,
    verify,
    storage
  );
} else {
  parentPort.on('message', async (task) => {
    try {
      parentPort.postMessage(await check(task));
    } catch {
      parentPort.postMessage(['invalid reference']);
    }
  });
  parentPort.postMessage('ready');
}
