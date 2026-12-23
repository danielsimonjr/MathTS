/** Exact integer helpers of the symbolic kernel. */

const factorials: bigint[] = [1n];

/** `n!` for a small non-negative integer. */
export function factorialBig(n: number): bigint {
  for (let k = factorials.length; k <= n; k++) factorials.push(factorials[k - 1] * BigInt(k));
  return factorials[n];
}

/** The binomial coefficient `C(n, k)` of small non-negative integers. */
export function binomialBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  return factorialBig(n) / (factorialBig(k) * factorialBig(n - k));
}
