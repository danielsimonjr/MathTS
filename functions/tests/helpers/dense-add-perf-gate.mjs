import { add } from '../../dist/index.js';
import { checkDenseArithmetic } from './dense-arithmetic-perf.mjs';

// Two closures of the same operation: one per arm (see checkDenseArithmetic).
checkDenseArithmetic(
  'dense-add',
  (a) => add(a, a),
  (a) => add(a, a)
);
