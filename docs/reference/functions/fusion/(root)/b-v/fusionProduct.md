# fusionProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/ring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/ring.ts)

**Surfaces:** package root

**Usage**

```ts
fusionProduct(ring: FusionRing, left: readonly bigint[], right: readonly bigint[]): bigint[]
```

**See Also:** [`frobeniusPerronDimensions`](frobeniusPerronDimensions.md) · [`fusionRing`](fusionRing.md) · [`fusionRingProduct`](fusionRingProduct.md) · [`universalGrading`](universalGrading.md)
<!-- END GENERATED -->

Multiply integral combinations of simple objects.

## Details

The two bigint vectors must have length equal to the rank. The entries follow the order of the simples, beginning with the tensor unit.

## Examples

### Basic Examples

```ts
fusionProduct(fibonacciCategory(), [0n, 1n], [0n, 1n]); // => [1n, 1n]
```

### Properties and Relations

Multiplication by the unit preserves every coefficient.

```ts
fusionProduct(isingCategory(), [1n, 0n, 0n], [2n, 3n, -1n]); // => [2n, 3n, -1n]
```
