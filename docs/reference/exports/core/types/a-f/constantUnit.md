# constantUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
constantUnit(key: string): string
```

**See Also:** [`constantPrecision`](constantPrecision.md) · [`convert_temperature`](convert_temperature.md) · [`find`](find.md) · [`findConstant`](findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Unit string of a CODATA 2022 physical constant by its SciPy key.

## Details

- Returns the SI unit of the constant, such as `'kg'` for `'electron mass'` or `'m s^-1'` for the speed of light in vacuum.
- A dimensionless constant returns `''`.
- An unknown key throws `RangeError`.

## Examples

### Basic Examples

```ts
constantUnit('electron mass'); // => "kg"
constantUnit('speed of light in vacuum'); // => "m s^-1"
```

## See Also

[`value`](../s-v/value.md), [`constantPrecision`](constantPrecision.md), and [`findConstant`](findConstant.md).
