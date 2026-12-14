// Slice 15 challenge (Refs #2484, Refs #1855): calls that mathjs 15.3.0 types
// as the operand type and that both runtimes return as that type; compat types them `unknown`.
import { all, create, type Complex, type Matrix } from '@danielsimonjr/mathts-compat';

const math = create(all);
const m = math.matrix([[1, 2]]);

export const f1: Matrix = math.dotMultiply(math.sparse([[1, 0]]), 2);
export const f2: Matrix = math.dotDivide(m, math.unit('1 m'));
export const f3: Complex = math.dotPow(math.complex(1, 1), 2);
