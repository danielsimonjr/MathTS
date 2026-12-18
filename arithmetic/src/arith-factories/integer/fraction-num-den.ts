/** Signed numerator and denominator. fraction.js stores a positive `n` and a sign `s`. */
export function fractionNumDen(x: {
  n?: bigint;
  d?: bigint;
  s?: bigint;
  numerator?: bigint;
  denominator?: bigint;
}): [bigint, bigint] {
  return typeof x.n === 'bigint' && typeof x.d === 'bigint'
    ? [x.s === -1n ? -x.n : x.n, x.d]
    : [x.numerator ?? 0n, x.denominator ?? 0n];
}
