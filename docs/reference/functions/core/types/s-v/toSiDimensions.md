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

Map the length-10 unit exponent vector onto the SI dimension record.

## Details

- `toSiDimensions(vector)` reads the length-10 `Unit` exponent vector and returns the `Dimensions` record with the seven base fields (`length`, `mass`, `time`, `current`, `temperature`, `amount`, `luminosity`).
- The mapping is `[M, L, T, I, Θ, cd, mol, angle, bit, solid angle]` → the named fields; the field order differs between the two shapes.
- Angle, bit and solid angle must be zero, otherwise a `RangeError` throws naming the index; `ignoreExtra: true` drops them instead.
- The vector must have exactly 10 finite components, and the mapping with [`fromSiDimensions`](../a-f/fromSiDimensions.md) is a round trip.

## Options

- **ignoreExtra**
  - Default: `false`.
  - Drop nonzero angle, bit and solid-angle exponents instead of throwing; the 7-field record has no place for them.

## Examples

### Basic Examples

```ts
toSiDimensions(fromSiDimensions(dim({ length: 1, time: -2 }))).length; // => 1
toSiDimensions(fromSiDimensions(dim({ length: 1, time: -2 }))).time; // => -2
```

## See Also

[`fromSiDimensions`](../a-f/fromSiDimensions.md) builds the 10-vector, and [`toSiDimensionVector`](toSiDimensionVector.md) reads the same vector into exact `Fraction` components.
