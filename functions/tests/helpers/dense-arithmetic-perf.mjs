import assert from 'node:assert/strict';
import { matrix } from '../../dist/index.js';
import {
  loadGateConfig,
  reportGate,
  wallClockAbGate,
} from '../../../tools/test/wall-clock-perf-gate.mjs';

/** Compare the same three-element calculation on an Array and on a boxed dense matrix. */
export function checkDenseArithmetic(name, operation) {
  const gate = loadGateConfig(name);
  const array = [1, 2, 3];
  const dense = matrix(array);
  assert.deepEqual(operation(dense).valueOf(), operation(array));
  let checksum = 0;
  function sample(input) {
    let result;
    for (let i = 0; i < 50000; i++) result = operation(input);
    checksum += result.valueOf()[0];
  }
  const result = wallClockAbGate(
    () => sample(array),
    () => sample(dense),
    gate
  );
  reportGate(gate, result, { checksum });
}
