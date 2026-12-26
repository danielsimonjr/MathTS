// Translated from Lean. Test against the original definitions before use.
// Repository: https://github.com/danielsimonjr/MathTS
// Commit: working tree
// License: MIT

import { Fraction } from '@danielsimonjr/mathts-core';

function natSub(x: bigint, y: bigint): bigint {
  return x < y ? 0n : x - y;
}

function div(x: bigint, y: bigint): bigint {
  if (y === 0n) return 0n;
  const q = x / y;
  if (x % y >= 0n) return q;
  return y > 0n ? q - 1n : q + 1n;
}

function mod(x: bigint, y: bigint): bigint {
  if (y === 0n) return x;
  const r = x % y;
  return r < 0n ? r + (y < 0n ? -y : y) : r;
}

function ratDiv(x: Fraction, y: Fraction): Fraction {
  return y.numerator === 0n ? new Fraction(0n) : x.divide(y);
}

// Lean name: LeanTranslation.natSub
// Axioms: none
export function translated0(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  const v0 = natSub(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.natDiv
// Axioms: none
export function translated1(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  const v0 = div(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.natMod
// Axioms: none
export function translated2(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  const v0 = mod(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.intDiv
// Axioms: none
export function translated3(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  const v0 = div(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.intMod
// Axioms: none
export function translated4(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  const v0 = mod(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.intArithmetic
// Axioms: none
export function translated5(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  const v0 = 2n;
  const v1 = x0 * v0;
  const v2 = v1 + x1;
  const v3 = 1n;
  const v4 = v2 - v3;
  return v4;
}

// Lean name: LeanTranslation.boolAnd
// Axioms: none
export function translated6(x0: boolean, x1: boolean): boolean {
  if (typeof x0 !== 'boolean') throw new TypeError('Expected boolean');
  if (typeof x1 !== 'boolean') throw new TypeError('Expected boolean');
  const v0 = x0 && x1;
  return v0;
}

// Lean name: LeanTranslation.natGuard
// Axioms: none
export function translated7(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  if (!(x0 < x1)) throw new RangeError('Lean hypothesis failed');
  const v0 = natSub(x1, x0);
  return v0;
}

// Lean name: LeanTranslation.ratDiv
// Axioms: propext, Classical.choice, Quot.sound
export function translated8(x0: Fraction, x1: Fraction): Fraction {
  if (!(x0 instanceof Fraction)) throw new TypeError('Expected Fraction');
  if (!(x1 instanceof Fraction)) throw new TypeError('Expected Fraction');
  const v0 = ratDiv(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.ratArithmetic
// Axioms: propext, Classical.choice, Quot.sound
export function translated9(x0: Fraction, x1: Fraction): Fraction {
  if (!(x0 instanceof Fraction)) throw new TypeError('Expected Fraction');
  if (!(x1 instanceof Fraction)) throw new TypeError('Expected Fraction');
  const v0 = new Fraction(2n);
  const v1 = x0.multiply(v0);
  const v2 = v1.add(x1);
  const v3 = new Fraction(1n);
  const v4 = v2.subtract(v3);
  return v4;
}

// Lean name: LeanTranslation.finAdd
// Axioms: none
export function translated10(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n || x0 >= 7n) throw new RangeError('Expected Fin');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n || x1 >= 7n) throw new RangeError('Expected Fin');
  const v0 = mod(x0 + x1, 7n);
  return v0;
}

// Lean name: LeanTranslation.finSub
// Axioms: none
export function translated11(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n || x0 >= 7n) throw new RangeError('Expected Fin');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n || x1 >= 7n) throw new RangeError('Expected Fin');
  const v0 = mod(x0 - x1, 7n);
  return v0;
}

// Lean name: LeanTranslation.finMul
// Axioms: none
export function translated12(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n || x0 >= 9007199254740997n) throw new RangeError('Expected Fin');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n || x1 >= 9007199254740997n) throw new RangeError('Expected Fin');
  const v0 = mod(x0 * x1, 9007199254740997n);
  return v0;
}

// Lean name: LeanTranslation.tri
// Axioms: none
export function translated13(x0: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  const v0 = 0n;
  let acc = v0;
  for (let i = 0n; i < x0; i++) {
    const v1 = 1n;
    const v2 = i + v1;
    const v3 = acc + v2;
    acc = v3;
  }
  return acc;
}
