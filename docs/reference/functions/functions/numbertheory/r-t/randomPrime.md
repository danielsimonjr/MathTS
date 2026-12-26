# randomPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
randomPrime(range: number | readonly [number, number], options?: Omit<RandomPrimeOptions, 'count'>): number
randomPrime(range: number | readonly [number, number], options: RandomPrimeOptions & { readonly count: number }): number[]
randomPrime(range: bigint | readonly [bigint, bigint], options?: Omit<RandomPrimeOptions, 'count'>): bigint
randomPrime(range: bigint | readonly [bigint, bigint], options: RandomPrimeOptions & { readonly count: number }): bigint[]
randomPrime(range: number | bigint | readonly [number, number] | readonly [bigint, bigint], options?: RandomPrimeOptions): number | bigint | number[] | bigint[]
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md)
<!-- END GENERATED -->

Draw a deterministic random prime from an interval.

## Details

- `randomPrime(range)` returns one prime in `[2, imax]` for a single bound or in `[imin, imax]` for a pair.
- The `seed` option makes the result repeatable; `count` returns an array of that many primes, with duplicates possible.
- It uses the seeded core PRNG rather than `Math.random()`; an interval with no prime throws `RangeError`.

## Examples

### Basic Examples

```ts
randomPrime(100, { seed: 42 }); // => 53
randomPrime([100, 200], { count: 5, seed: 7 }); // => [101, 103, 199, 173, 151]
```

### Scope

```ts
randomPrime([20, 30], { seed: 3 }); // => 29
```

## See Also

[`primes`](../p-q/primes.md) for all primes in a range, [`isPrime`](../../typed/i-1/isPrime.md) for the primality test, and [`nextPrime`](../../typed/n-1/nextPrime.md) for a deterministic next prime.
