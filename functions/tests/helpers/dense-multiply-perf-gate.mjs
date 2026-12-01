import { multiply } from '../../dist/index.js';
import { checkDenseArithmetic } from './dense-arithmetic-perf.mjs';

checkDenseArithmetic('dense-multiply', (a) => multiply(a, 2));
