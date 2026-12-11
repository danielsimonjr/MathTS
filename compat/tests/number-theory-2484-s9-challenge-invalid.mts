// Slice 9 challenge (Refs #2484, Refs #1855): calls that throw a TypeError in
// both pinned mathjs 15.3.0 and compat at runtime, and that the mathjs
// declarations reject. Every line below MUST produce a tsc diagnostic; the
// test asserts one per marked line (no suppression comments are used).
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const n1 = math.hypot(math.complex(3, 4), 4); // INVALID: Unexpected type of argument in function hypot
export const n2 = math.hypot(3, [4]); // INVALID: Unexpected type of argument in function hypot
export const n3 = math.lcm([4, 6]); // INVALID: Too few arguments in function lcm
export const n4 = math.hypot(); // INVALID: Too few arguments in function hypot
