# perfectNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
perfectNumber(n: number | bigint): bigint
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](partitionsQ.md) · [`polygonalNumber`](polygonalNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Return an exact even perfect number by index.

## Details

- `perfectNumber(n)` returns the `n`-th even perfect number `2^(p-1) · (2^p - 1)` for the `n`-th Mersenne prime exponent `p`.
- It always returns a bigint because index 8 exceeds `Number.MAX_SAFE_INTEGER`; the index range is 1 through 25.

## Examples

### Basic Examples

```ts
perfectNumber(1); // => 6n
perfectNumber(4); // => 8128n
```

### Scope

```ts
perfectNumber(5); // => 33550336n
perfectNumber(8); // => 2305843008139952128n
```

## See Also

[`isPerfect`](../i-l/isPerfect.md) for testing a candidate, [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) for the exponent table, and [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) for testing an exponent.
