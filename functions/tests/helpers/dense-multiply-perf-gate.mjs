import { multiply } from '../../dist/index.js';
import { checkDenseArithmetic } from './dense-arithmetic-perf.mjs';

// Two closures of the same operation: one per arm (see checkDenseArithmetic).
checkDenseArithmetic(
  'dense-multiply',
  (a) => multiply(a, 2),
  (a) => multiply(a, 2)
);
