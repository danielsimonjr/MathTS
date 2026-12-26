# nu2lambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nu2lambda(nu: number): number
nu2lambda(nu: Float64Array): Float64Array
nu2lambda(nu: readonly number[]): number[]
nu2lambda(nu: NumericArrayInput): NumericArrayInput
```

**See Also:** [`constantPrecision`](../a-f/constantPrecision.md) · [`constantUnit`](../a-f/constantUnit.md) · [`convert_temperature`](../a-f/convert_temperature.md) · [`find`](../a-f/find.md) · [`findConstant`](../a-f/findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Convert an optical frequency in hertz to a vacuum wavelength in meters.

## Details

- The relation is `lambda = c / nu` with the exact SI speed of light `299792458 m/s`.
- Scalars, arrays and `Float64Array`s are converted element-wise.
- A non-numeric input throws `TypeError`.

## Examples

### Basic Examples

```ts
nu2lambda(6e14); // => 4.996540966666667e-7
```

### Scope

```ts
nu2lambda([6e14]); // => [4.996540966666667e-7]
```

## See Also

[`lambda2nu`](../g-m/lambda2nu.md), [`convert_temperature`](../a-f/convert_temperature.md), and [`value`](../s-v/value.md).
