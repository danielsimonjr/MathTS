# unitToRationalDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-dimension.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-dimension.ts)

**Surfaces:** functions export

**Usage**

```ts
unitToRationalDimension(unitName: string, options?: UnitDimensionOptions): RationalDimension
```

**See Also:** [`inferScalarDimension`](../g-n/inferScalarDimension.md) · [`solveParameterDimensions`](../p-s/solveParameterDimensions.md)
<!-- END GENERATED -->

The SI dimension of a unit name as a rational exponent vector.

## Details

- Builds `new Unit(1, unitName)` and maps its exponent vector through the SI-dimension map; the result is a length-7 `RationalDimension` of exact `Fraction` exponents.
- Supplementary angle and solid-angle exponents (`rad`, `deg`, `sr`, ...) map to a dimensionless vector; information units (`bit`, `byte`, ...) are not representable in the seven SI base dimensions and throw `UnitParseError`.
- An unknown unit name throws the same `UnitParseError` `Unit` already throws; `unitName` must be a string.
- `options.mapUnit` lets the caller supply the dimension, so a unit such as `bit` can map to a caller-chosen vector.

## Examples

### Basic Examples

```ts
unitToRationalDimension('m')[0].toString(); // => '1'
unitToRationalDimension('m')[2].toString(); // => '0'
```

## See Also

[`inferScalarDimension`](../g-n/inferScalarDimension.md) and [`solveParameterDimensions`](../p-s/solveParameterDimensions.md) consume these vectors.
