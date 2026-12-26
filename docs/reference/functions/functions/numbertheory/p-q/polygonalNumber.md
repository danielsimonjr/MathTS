# polygonalNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
polygonalNumber(n: number): number
polygonalNumber(n: bigint): bigint
polygonalNumber(r: number, n: number): number
polygonalNumber(r: bigint | number, n: bigint | number): bigint
polygonalNumber(rOrN: number | bigint, n?: number | bigint): number | bigint
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](partitionsQ.md) · [`perfectNumber`](perfectNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Compute a polygonal or figurate number.

## Details

- `polygonalNumber(n)` returns the `n`-th triangular number; `polygonalNumber(r, n)` returns the `n`-th `r`-gonal number.
- The formula is `n · ((r-2)n - (r-4)) / 2`, evaluated exactly with bigint intermediates.
- Negative `n` gives the generalized polygonal numbers; any bigint input makes the result a bigint.

## Examples

### Basic Examples

```ts
polygonalNumber(5); // => 15
polygonalNumber(4, 5); // => 25
```

### Scope

```ts
polygonalNumber(5, 4); // => 22
polygonalNumber(5, -2); // => 7
```

### Properties and Relations

```ts
polygonalNumber(4n, 5n); // => 25n
```

## See Also

[`factorial`](../../../statistics/counting/b-s/factorial.md) for another figurate-related product and [`narayana`](../m-o/narayana.md) for polygonal-style coefficient identities.
