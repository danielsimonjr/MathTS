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

function ratDiv(x: Fraction, y: Fraction): Fraction {
  return y.numerator === 0n ? new Fraction(0n) : x.divide(y);
}

// Lean name: LeanTranslation.clampI
// Axioms: none
export function translated0(x0: bigint, x1: bigint, x2: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x2 !== 'bigint') throw new TypeError('Expected bigint');
  if (!(x0 <= x1)) throw new RangeError('Lean hypothesis failed');
  let v0: bigint;
  if (x2 < x0) {
    v0 = x0;
  } else {
    let v1: bigint;
    if (x1 < x2) {
      v1 = x1;
    } else {
      v1 = x2;
    }
    v0 = v1;
  }
  return v0;
}

// Lean name: LeanTranslation.natDistance
// Axioms: none
export function translated1(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  let v0: bigint;
  if (x0 <= x1) {
    const v1 = natSub(x1, x0);
    v0 = v1;
  } else {
    const v2 = natSub(x0, x1);
    v0 = v2;
  }
  return v0;
}

// Lean name: LeanTranslation.natSafe
// Axioms: none
export function translated2(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  let v0: bigint;
  if (x1 === 0n) {
    v0 = x0;
  } else {
    const v1 = div(x0, x1);
    v0 = v1;
  }
  return v0;
}

// Lean name: LeanTranslation.descending
// Axioms: none
export function translated3(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (!(x1 < x0)) throw new RangeError('Lean hypothesis failed');
  const v0 = x0 - x1;
  return v0;
}

// Lean name: LeanTranslation.guardedDiv
// Axioms: none
export function translated4(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (!(x1 !== 0n)) throw new RangeError('Lean hypothesis failed');
  const v0 = div(x0, x1);
  return v0;
}

// Lean name: LeanTranslation.piecewise
// Axioms: none
export function translated5(x0: bigint, x1: bigint): boolean {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  let v0: boolean;
  if (x0 <= x1) {
    v0 = true;
  } else {
    v0 = false;
  }
  return v0;
}

// Lean name: LeanTranslation.ratWhen
// Axioms: propext, Classical.choice, Quot.sound
export function translated6(x0: Fraction, x1: Fraction, x2: bigint): Fraction {
  if (!(x0 instanceof Fraction)) throw new TypeError('Expected Fraction');
  if (!(x1 instanceof Fraction)) throw new TypeError('Expected Fraction');
  if (typeof x2 !== 'bigint') throw new TypeError('Expected bigint');
  if (x2 < 0n) throw new RangeError('Expected Nat');
  let v0: Fraction;
  if (x2 === 0n) {
    v0 = x0;
  } else {
    const v1 = ratDiv(x0, x1);
    v0 = v1;
  }
  return v0;
}

// Lean name: LeanTranslation.qInt
// Axioms: propext, Classical.choice, Quot.sound
export function translated7(x0: Fraction, x1: bigint): Fraction {
  if (!(x0 instanceof Fraction)) throw new TypeError('Expected Fraction');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  const v0 = new Fraction(0n);
  let acc = v0;
  for (let i = 0n; i < x1; i++) {
    const v1 = new Fraction(1n);
    const v2 = x0.multiply(acc);
    const v3 = v1.add(v2);
    acc = v3;
  }
  return acc;
}

// Lean name: LeanTranslation.earlier
// Axioms: none
export function translated8(x0: bigint, x1: bigint): boolean {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  let v0: boolean;
  if (x0 < x1) {
    v0 = true;
  } else {
    v0 = false;
  }
  return v0;
}

// Lean name: LeanTranslation.mismatch
// Axioms: none
export function translated9(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  let v0: bigint;
  if (x0 === x1) {
    const v1 = 0n;
    v0 = v1;
  } else {
    const v2 = 1n;
    v0 = v2;
  }
  return v0;
}

// Lean name: LeanTranslation.natGuarded
// Axioms: none
export function translated10(x0: bigint, x1: bigint): bigint {
  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');
  if (x0 < 0n) throw new RangeError('Expected Nat');
  if (typeof x1 !== 'bigint') throw new TypeError('Expected bigint');
  if (x1 < 0n) throw new RangeError('Expected Nat');
  if (!(x0 <= x1)) throw new RangeError('Lean hypothesis failed');
  const v0 = natSub(x1, x0);
  return v0;
}
