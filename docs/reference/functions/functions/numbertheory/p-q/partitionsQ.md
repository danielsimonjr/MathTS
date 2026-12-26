# partitionsQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
partitionsQ(n: number): number
partitionsQ(n: bigint): bigint
partitionsQ(n: number | bigint): number | bigint
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`perfectNumber`](perfectNumber.md) · [`polygonalNumber`](polygonalNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Count partitions of an integer into distinct or odd parts.

## Details

- `partitionsQ(n)` counts partitions of `n` into distinct positive parts, which Euler's identity equates with partitions into odd parts.
- It is computed exactly with the pentagonal-number recurrence and returns a number for number input and a bigint for bigint input.
- `n` must be a non-negative integer no greater than 100,000; `partitionsQ(0)` is 1.

## Examples

### Basic Examples

```ts
partitionsQ(5); // => 3
partitionsQ(10); // => 10
```

### Scope

```ts
partitionsQ(0); // => 1
partitionsQ(100n); // => 444793n
```

## See Also

[`integerPartitionsGen`](../i-l/integerPartitionsGen.md) for listing all partitions and [`partitions`](../../typed/p-1/partitions.md) for the unrestricted count.
