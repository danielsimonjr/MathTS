# fusionRing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/ring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/ring.ts)

**Surfaces:** package root

**Usage**

```ts
fusionRing(N: FusionRing['N']): FusionRing
```

**See Also:** [`frobeniusPerronDimensions`](frobeniusPerronDimensions.md) · [`fusionProduct`](fusionProduct.md) · [`fusionRingProduct`](fusionRingProduct.md) · [`universalGrading`](universalGrading.md)
<!-- END GENERATED -->

Validate a finite table of simple-object products.

## Details

The tensor entry at a,b,c is the multiplicity of c in the product of a and b. The unit is zero. Ranks are bounded by 16 and multiplicities by 100,000.

## Examples

### Basic Examples

```ts
const trivial = fusionRing([[[1]]]);
trivial.dual; // => [0]
```

### Properties and Relations

For the cyclic group of order three, each dual is the additive inverse.

```ts
const r = fusionRing(cyclicCategory(3).N);
r.dual; // => [0, 2, 1]
```
