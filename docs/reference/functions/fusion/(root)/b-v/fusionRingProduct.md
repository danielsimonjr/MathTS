# fusionRingProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/ring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/ring.ts)

**Surfaces:** package root

**Usage**

```ts
fusionRingProduct(a: FusionRing, b: FusionRing): FusionRing
```

**See Also:** [`frobeniusPerronDimensions`](frobeniusPerronDimensions.md) · [`fusionProduct`](fusionProduct.md) · [`fusionRing`](fusionRing.md) · [`universalGrading`](universalGrading.md)
<!-- END GENERATED -->

Construct a tensor product of based fusion rings.

## Details

The second index varies fastest in the product basis. The product ring must satisfy the same rank and multiplicity bounds as each input.

## Examples

### Basic Examples

```ts
const r = fusionRingProduct(isingCategory(), fibonacciCategory());
r.N.length; // => 6
```

### Properties and Relations

Duals act separately on each factor.

```ts
const r = fusionRingProduct(fibonacciCategory(), cyclicCategory(3));
r.dual; // => [0, 2, 1, 3, 5, 4]
```
