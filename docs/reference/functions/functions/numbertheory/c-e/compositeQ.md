# compositeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
compositeQ(x: unknown): boolean
```

**See Also:** [`coprimeQ`](coprimeQ.md) · [`divisible`](divisible.md) · [`divisorSum`](divisorSum.md) · [`evenQ`](evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Test whether a value is a positive composite integer.

## Details

- `compositeQ(x)` is true exactly when `x` is an integer at least 4 that is not prime.
- It returns false for 0, 1, primes, negative integers, non-integers, infinities, and non-numeric values.
- Bigint input is tested exactly with trial division and Miller–Rabin.

## Examples

### Basic Examples

```ts
compositeQ(4); // => true
compositeQ(7); // => false
```

### Scope

```ts
compositeQ(1); // => false
compositeQ(-4); // => false
```

## See Also

[`isPrime`](../../typed/i-1/isPrime.md) for the complementary primality test and [`isPrimePower`](../i-l/isPrimePower.md) for composites with one distinct prime factor.
