# fromSiDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
fromSiDimensions(dimensions: Dimensions): number[]
```

**See Also:** [`fromSiDimensionVector`](fromSiDimensionVector.md) · [`toSiDimensionVector`](../s-v/toSiDimensionVector.md) · [`toSiDimensions`](../s-v/toSiDimensions.md)
<!-- END GENERATED -->

Map a Dimensions record onto the length-10 unit exponent vector.

## Details

- `fromSiDimensions(dimensions)` returns the vector `Unit` stores: `[mass, length, time, current, temperature, luminosity, amount, 0, 0, 0]`.
- The record's seven fields must be finite numbers; a missing or non-finite value throws a `TypeError` naming the field.
- Angle, bit and solid angle are zero: the record has no place for them, so a vector holding those dimensions is the `toSiDimensions` direction.

## Options

- None.

## Examples

### Basic Examples

```ts
fromSiDimensions(dim({ length: 1, time: -2 })); // => [0, 1, -2, 0, 0, 0, 0, 0, 0, 0]
```

## See Also

[`toSiDimensions`](../s-v/toSiDimensions.md) maps the vector back onto the record, and [`dim`](dim.md) builds the record.
