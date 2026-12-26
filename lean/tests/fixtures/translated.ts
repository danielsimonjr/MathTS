// Translated from Lean. Test against the original definitions before use.
// Repository: https://github.com/danielsimonjr/MathTS
// Commit: working tree
// License: MIT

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
