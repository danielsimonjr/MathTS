# thueMorse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
thueMorse(n: number | bigint): 0 | 1
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](riemannR.md) · [`rudinShapiro`](rudinShapiro.md)
<!-- END GENERATED -->

Evaluate a term of the Thue–Morse parity sequence.

## Details

- `thueMorse(n)` is `popcount(n) mod 2`, so it is 1 exactly when the binary expansion of `n` has an odd number of 1 bits.
- The result is `0` or `1`; bigint input is supported.
- `n` must be a non-negative integer.

## Examples

### Basic Examples

```ts
thueMorse(0); // => 0
thueMorse(1); // => 1
```

### Scope

```ts
thueMorse(2); // => 1
thueMorse(3); // => 0
```

### Properties and Relations

```ts
thueMorse((1n << 65n) - 1n); // => 1
```

## See Also

[`rudinShapiro`](rudinShapiro.md) for the related overlapping-pair parity and [`grayCode`](../f-h/grayCode.md) for another bit-based sequence.
