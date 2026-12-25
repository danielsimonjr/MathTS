# fromSiDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
fromSiDimensions(dimensions: Dimensions): number[]
```

**See Also:** [`fromSiDimensionVector`](fromSiDimensionVector.md) · [`toSiDimensionVector`](../r-u/toSiDimensionVector.md) · [`toSiDimensions`](../r-u/toSiDimensions.md)
<!-- END GENERATED -->

Map SI base dimensions onto a length-10 unit exponent vector.

## Details

- `fromSiDimensions(dimensions)` reads the seven `Dimensions` fields and returns the length-10 vector `Unit` stores: mass, length, time, current, temperature, luminosity, amount at indexes 0-6, and angle, bit and solid angle set to 0 at indexes 7-9.
- A non-finite field throws `TypeError`.

## Examples

### Basic Examples

```ts
fromSiDimensions(dim({ length: 1, mass: 1, time: -2 })); // => [1,1,-2,0,0,0,0,0,0,0]
```

## See Also

[`toSiDimensions`](../r-u/toSiDimensions.md) is the inverse mapping., [`fromSiDimensionVector`](fromSiDimensionVector.md) takes the `[L,M,T,I,Θ,N,J]` tuple instead., [`dim`](dim.md) builds the `Dimensions` record..
