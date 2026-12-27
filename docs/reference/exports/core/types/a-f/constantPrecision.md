# constantPrecision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
constantPrecision(key: string): number
```

**See Also:** [`constantUnit`](constantUnit.md) · [`convert_temperature`](convert_temperature.md) · [`find`](find.md) · [`findConstant`](findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Relative uncertainty of a CODATA 2022 physical constant by its SciPy key.

## Details

- Returns `uncertainty / value`, signed like `scipy.constants.precision`; exact constants give `0`.
- The key is the exact table name of `findConstant`, such as `'electron mass'`.
- An unknown key throws `RangeError`.

## Examples

### Basic Examples

```ts
constantPrecision('electron mass'); // => 3.0737534919376406e-10
```

## See Also

[`value`](../s-v/value.md), [`constantUnit`](constantUnit.md), and [`findConstant`](findConstant.md).
