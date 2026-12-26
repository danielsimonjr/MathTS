# mersennePrimeExponentQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
mersennePrimeExponentQ(p: unknown): boolean
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](mersennePrimeExponent.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Test whether 2^p - 1 is prime.

## Details

- `mersennePrimeExponentQ(p)` returns false for non-integers, non-primes, and `p < 2`.
- For `p <= 20,000` it verifies the exponent directly with the exact Lucas–Lehmer test.
- For larger `p` it uses the verified GIMPS table; an unverified prime above the largest known exponent throws `RangeError`.

## Examples

### Basic Examples

```ts
mersennePrimeExponentQ(2); // => true
mersennePrimeExponentQ(11); // => false
```

### Scope

```ts
mersennePrimeExponentQ(31); // => true
mersennePrimeExponentQ(127); // => true
```

### Properties and Relations

```ts
mersennePrimeExponentQ(1); // => false
mersennePrimeExponentQ(4); // => false
```

## See Also

[`mersennePrimeExponent`](mersennePrimeExponent.md) for the known exponents and [`isPrime`](../../typed/i-1/isPrime.md) for ordinary primality.
