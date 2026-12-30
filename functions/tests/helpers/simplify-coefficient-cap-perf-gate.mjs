/**
 * Isolated Node gate for #716: `simplify` of a polynomial with a coefficient above the
 * canonical-form cap must not walk the divisors of the coefficient (an O(|c|) loop).
 * Limit and round counts: tools/test/wall-clock-gates.json ("simplify-coefficient-cap").
 * The baseline arm simplifies `x^2 + 2`; the candidate arm simplifies `x^2 + 2000000000`.
 * stdout: one JSON line, see reportGate.
 */
import { simplify } from '../../dist/index.js';
import {
  loadGateConfig,
  reportGate,
  wallClockAbGate,
} from '../../../tools/test/wall-clock-perf-gate.mjs';

const gate = loadGateConfig('simplify-coefficient-cap');

let checksum = 0;

// Measure equal batches so a single scheduling delay has less effect on the arm ratio.
function measure(expression) {
  for (let i = 0; i < 32; i++) checksum += String(simplify(expression)).length;
}

const result = wallClockAbGate(
  () => measure('x^2 + 2'),
  () => measure('x^2 + 2000000000'),
  { ...gate, warmup: { minPairs: 4, maxPairs: 8 } }
);

reportGate(gate, result, { checksum });
