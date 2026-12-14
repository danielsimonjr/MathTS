import assert from 'node:assert/strict';
import { matrix } from '../../dist/index.js';
import {
  loadGateConfig,
  reportGate,
  wallClockAbGate,
} from '../../../tools/test/wall-clock-perf-gate.mjs';

const CALLS = 50000;
// Varying three-element operands, the same data for both arms. The count is a power of
// two, so `i & MASK` indexes them.
const COUNT = 64;
const MASK = COUNT - 1;

/**
 * Compare the same three-element calculation on an Array and on a boxed dense matrix.
 *
 * `onArray` and `onDense` must be two separately written closures of the same operation,
 * and each arm has its own loop below: a closure or a loop shared by the two arms has call
 * sites whose feedback sees both an Array and a matrix, and the ratio then measures V8's
 * compile state of that shared site (#2757). Every result is consumed.
 *
 * @param {string} name gate name in tools/test/wall-clock-gates.json
 * @param {(a: unknown) => { valueOf(): number[] }} onArray the operation, called with Arrays
 * @param {(a: unknown) => { valueOf(): number[] }} onDense the same operation, called with dense matrices
 */
export function checkDenseArithmetic(name, onArray, onDense) {
  assert.notEqual(onArray, onDense, 'each arm needs its own closure');
  const gate = loadGateConfig(name);
  const arrays = Array.from({ length: COUNT }, (_, k) => [k + 1, (k % 7) - 3.5, 0.25 * k]);
  const denses = arrays.map((a) => matrix(a));
  for (let k = 0; k < COUNT; k++) {
    assert.deepEqual(onDense(denses[k]).valueOf(), onArray(arrays[k]));
  }
  let sink = 0;
  const sums = { array: NaN, dense: NaN };
  // The two loops are written out the same way on purpose (see above).
  function arrayLoop() {
    let acc = 0;
    for (let i = 0; i < CALLS; i++) acc += onArray(arrays[i & MASK]).valueOf()[0];
    return acc;
  }
  function denseLoop() {
    let acc = 0;
    for (let i = 0; i < CALLS; i++) acc += onDense(denses[i & MASK]).valueOf()[0];
    return acc;
  }
  const result = wallClockAbGate(
    () => {
      sums.array = arrayLoop();
      sink += sums.array;
    },
    () => {
      sums.dense = denseLoop();
      sink += sums.dense;
    },
    gate
  );
  if (!result.aa && sums.array !== sums.dense) {
    throw new Error(`${name} sums differ: Array ${sums.array}, dense ${sums.dense}`);
  }
  reportGate(gate, result, { checksum: sums.array, sink: Number.isFinite(sink) });
}
