# toSiDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
toSiDimensions(vector: readonly number[], options?: SiDimensionOptions): Dimensions
```

**See Also:** [`fromSiDimensionVector`](../a-f/fromSiDimensionVector.md) · [`fromSiDimensions`](../a-f/fromSiDimensions.md) · [`toSiDimensionVector`](toSiDimensionVector.md)
<!-- END GENERATED -->

Map a length-10 unit exponent vector onto the seven SI base dimensions.

## Details

- The vector is read in `Unit` order — mass, length, time, current, temperature, luminosity, amount, angle, bit, solid angle — and the seven SI fields land in the returned `Dimensions` record. Angle, bit and solid angle (indexes 7-9) have no SI field.
- A vector of another length, or a non-finite component, throws `TypeError`. A nonzero exponent at indexes 7-9 throws `RangeError`, unless `ignoreExtra: true` drops it.

## Examples

### Basic Examples

```ts
toSiDimensions([1, 1, -2, 0, 0, 0, 0, 0, 0, 0]); // => {"length":1,"mass":1,"time":-2,"current":0,"temperature":0,"amount":0,"luminosity":0}
toSiDimensions([0, 1, 0, 0, 0, 0, 0, 1, 0, 0], { ignoreExtra: true }); // => {"length":1,"mass":0,"time":0,"current":0,"temperature":0,"amount":0,"luminosity":0}
```

## See Also

[`fromSiDimensions`](../a-f/fromSiDimensions.md) is the inverse mapping., [`toSiDimensionVector`](toSiDimensionVector.md) gives exact Fraction components., [`dim`](../a-f/dim.md) builds a `Dimensions` record directly..
