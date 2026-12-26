# lambda2nu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lambda2nu(lambda_: number): number
lambda2nu(lambda_: Float64Array): Float64Array
lambda2nu(lambda_: readonly number[]): number[]
lambda2nu(lambda_: NumericArrayInput): NumericArrayInput
```

**See Also:** [`constantPrecision`](../a-f/constantPrecision.md) · [`constantUnit`](../a-f/constantUnit.md) · [`convert_temperature`](../a-f/convert_temperature.md) · [`find`](../a-f/find.md) · [`findConstant`](../a-f/findConstant.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Convert a vacuum wavelength in meters to optical frequency in hertz.

## Details

- The relation is `nu = c / lambda` with the exact SI speed of light `299792458 m/s`.
- Scalars, arrays and `Float64Array`s are converted element-wise.
- A non-numeric input throws `TypeError`.

## Examples

### Basic Examples

```ts
lambda2nu(500e-9); // => 599584916000000
```

### Scope

```ts
lambda2nu([500e-9]); // => [599584916000000]
```

## See Also

[`nu2lambda`](../n-r/nu2lambda.md), [`convert_temperature`](../a-f/convert_temperature.md), and [`value`](../s-v/value.md).
