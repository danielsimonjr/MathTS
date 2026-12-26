# universalGrading

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/ring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/ring.ts)

**Surfaces:** package root

**Usage**

```ts
universalGrading(ring: FusionRing): { degrees: number[]; table: number[][]; }
```

**See Also:** [`frobeniusPerronDimensions`](frobeniusPerronDimensions.md) · [`fusionProduct`](fusionProduct.md) · [`fusionRing`](fusionRing.md) · [`fusionRingProduct`](fusionRingProduct.md)
<!-- END GENERATED -->

Find the largest group grading of a fusion ring.

## Details

Every simple summand of a product gets the same degree. The algorithm closes these identifications under multiplication and returns the degree of each simple and the group table.

## Examples

### Basic Examples

```ts
universalGrading(isingCategory()).degrees; // => [0, 1, 0]
```

### Properties and Relations

The Fibonacci ring has only the trivial grading because the square of τ contains both simples.

```ts
universalGrading(fibonacciCategory()).table; // => [[0]]
```
