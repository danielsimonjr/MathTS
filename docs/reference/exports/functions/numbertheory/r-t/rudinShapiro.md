# rudinShapiro

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
rudinShapiro(n: number | bigint): -1 | 1
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](riemannR.md) · [`shiftRegisterSequence`](shiftRegisterSequence.md)
<!-- END GENERATED -->

Evaluate a term of the Rudin–Shapiro sequence.

## Details

- `rudinShapiro(n)` is `(-1)^a(n)`, where `a(n)` counts overlapping `11` pairs in the binary expansion of `n`.
- It computes the sign from the popcount of `n AND (n >> 1)`, returning `1` or `-1`.
- `n` must be a non-negative integer; bigint input is supported.

## Examples

### Basic Examples

```ts
rudinShapiro(0); // => 1
rudinShapiro(3); // => -1
```

### Scope

```ts
rudinShapiro(7); // => 1
rudinShapiro(15n); // => -1
```

## See Also

[`thueMorse`](thueMorse.md) for the related bit-parity sequence and [`grayCode`](../f-h/grayCode.md) for another binary sequence.
