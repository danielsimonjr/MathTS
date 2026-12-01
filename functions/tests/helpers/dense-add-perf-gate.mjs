import { add } from '../../dist/index.js';
import { checkDenseArithmetic } from './dense-arithmetic-perf.mjs';

checkDenseArithmetic('dense-add', (a) => add(a, a));
