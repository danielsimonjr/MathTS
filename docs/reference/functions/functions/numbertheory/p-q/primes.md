# primes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
primes(n: number): number[]
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md)
<!-- END GENERATED -->

List every prime up to a given upper bound.

## Details

- `primes(n)` returns all primes `<= floor(n)` in ascending order using an odd-only sieve of Eratosthenes.
- `primes(n)` is `[]` for `n < 2`; `n` must be finite and at most 50,000,000.
- The result includes 2 and excludes the bound itself unless it is prime.

## Examples

### Basic Examples

```ts
primes(10); // => [2, 3, 5, 7]
primes(2); // => [2]
```

### Scope

```ts
primes(1); // => []
primes(30); // => [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
```

## See Also

[`prevPrime`](prevPrime.md) and [`nextPrime`](../../typed/n-1/nextPrime.md) for primes around a value, [`isPrime`](../../typed/i-1/isPrime.md) for a single test, and [`primorial`](primorial.md) for the product of primes.
