// Slice 11 challenge (Refs #2484, Refs #1855): calls that throw a TypeError in
// both pinned mathjs 15.3.0 and compat at runtime, and that the mathjs
// declarations reject. Every line below MUST produce a tsc diagnostic; the
// test asserts one per marked line (no suppression comments are used).
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const n1 = math.cbrt(math.fraction(1, 8)); // INVALID: Cannot implicitly convert a Fraction to BigNumber
export const n2 = math.cbrt(math.matrix([8])); // INVALID: Function 'cbrt' doesn't apply to matrices
export const n3 = math.cube([2]); // INVALID: Function 'cube' doesn't apply to matrices
export const n4 = math.chain(math.fraction(1, 8)).cbrt(); // INVALID: Cannot implicitly convert a Fraction to BigNumber
export const n5 = math.cbrt(math.unit('8 m^3'), true); // INVALID: Too many arguments in function cbrt
