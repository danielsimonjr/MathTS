# toSiDimensionVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
toSiDimensionVector(vector: readonly number[], options?: SiDimensionOptions): SiDimensionVector
```

**See Also:** [`fromSiDimensionVector`](../a-f/fromSiDimensionVector.md) · [`fromSiDimensions`](../a-f/fromSiDimensions.md) · [`toSiDimensions`](toSiDimensions.md)
<!-- END GENERATED -->

Map a length-10 unit exponent vector onto exact `[L, M, T, I, Θ, N, J]`.

## Details

- The result is a 7-tuple of `Fraction` components in BIPM order L, M, T, I, Θ, N, J, one per SI base quantity.
- A non-integer component converts with `Fraction.fromNumber`: continued-fraction convergents with a denominator cap of one million, so a value whose simplest denominator exceeds the cap becomes the last in-cap convergent (`1e-7` is `0/1`). `NaN` and `Infinity` throw; `-0` normalizes to `0/1`.
- Like `toSiDimensions`, this rejects a nonzero angle, bit or solid-angle exponent unless `ignoreExtra: true`.

## Examples

### Basic Examples

```ts
toSiDimensionVector([1, 1, -2, 0, 0, 0, 0, 0, 0, 0]).map((f) => f.toNumber()); // => [1,1,-2,0,0,0,0]
toSiDimensionVector([0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0])[2].toNumber(); // => 0.5
```

## See Also

[`toSiDimensions`](toSiDimensions.md) gives the numeric `Dimensions` record instead., [`fromSiDimensionVector`](../a-f/fromSiDimensionVector.md) is the inverse mapping..
