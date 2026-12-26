# frobeniusPerronDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/ring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/ring.ts)

**Surfaces:** package root

**Usage**

```ts
frobeniusPerronDimensions(ring: FusionRing, tolerance?: number): number[]
```

**See Also:** [`fusionProduct`](fusionProduct.md) · [`fusionRing`](fusionRing.md) · [`fusionRingProduct`](fusionRingProduct.md) · [`universalGrading`](universalGrading.md)
<!-- END GENERATED -->

Approximate positive dimensions for all simple objects.

## Details

Power iteration normalizes at the unit. The numerical check tests relative residuals for all products against a tolerance of 1e-12 by default. Failure after 1,024 iterations throws.

## Examples

### Basic Examples

```ts
const d = frobeniusPerronDimensions(fibonacciCategory());
Math.abs(d[1] - (1 + Math.sqrt(5)) / 2) < 1e-11; // => true
```

### Properties and Relations

All simple objects of a pointed category have dimension one.

```ts
frobeniusPerronDimensions(cyclicCategory(3)); // => [1, 1, 1]
```
