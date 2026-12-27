# prime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
prime(args_0: number): number
prime(args_0: bigint): bigint
prime(args_0: Fraction): Fraction
prime(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md)
<!-- END GENERATED -->

The n-th prime number (1-based); `prime(1)` is 2.

## Details

- `n` — Positive integer index; a non-integer or `n < 1` throws.
- Segmented sieve of Eratosthenes with an `n*(ln(n) + ln(ln(n)))` bound; `1e9` counts primes in about 8 s.

## Examples

### Basic Examples

```ts
prime(10); // => 29
prime(1); // => 2
```

## See Also

[`primePi`](primePi.md) counts, [`isPrime`](../i-1/isPrime.md) tests, [`nextPrime`](../n-1/nextPrime.md) steps forward.
