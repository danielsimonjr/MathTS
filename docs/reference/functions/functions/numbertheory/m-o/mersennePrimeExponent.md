# mersennePrimeExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
mersennePrimeExponent(n: number | bigint): number
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponentQ`](mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Return the exponent of a known Mersenne prime by index.

## Details

- `mersennePrimeExponent(n)` returns `p` such that `2^p - 1` is the `n`-th Mersenne prime, using the table of 52 known exponents.
- The index runs from 1 to 52, from exponent 2 through 136,279,841.
- An index outside that range throws `RangeError`.

## Examples

### Basic Examples

```ts
mersennePrimeExponent(1); // => 2
mersennePrimeExponent(5); // => 13
```

### Scope

```ts
mersennePrimeExponent(10); // => 89
mersennePrimeExponent(52); // => 136279841
```

## See Also

[`mersennePrimeExponentQ`](mersennePrimeExponentQ.md) for testing an exponent and [`perfectNumber`](../p-q/perfectNumber.md) for the even perfect number built from it.
