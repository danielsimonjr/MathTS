# value

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
value(key: string): number
```

**See Also:** [`constantPrecision`](../a-f/constantPrecision.md) · [`constantUnit`](../a-f/constantUnit.md) · [`convert_temperature`](../a-f/convert_temperature.md) · [`find`](../a-f/find.md) · [`findConstant`](../a-f/findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md)
<!-- END GENERATED -->

Value of a CODATA 2022 physical constant by its SciPy key name.

## Details

- The table is keyed by SciPy-style names such as `'proton mass'` and `'speed of light in vacuum'` and carries CODATA 2022 values with units and relative uncertainties.
- The result is a plain number; `constantUnit(key)` names the unit and `constantPrecision(key)` the relative uncertainty.
- An unknown key throws `RangeError`.

## Examples

### Basic Examples

```ts
value('proton mass'); // => 1.67262192595e-27
value('speed of light in vacuum'); // => 299792458
```

## See Also

[`constantUnit`](../a-f/constantUnit.md), [`constantPrecision`](../a-f/constantPrecision.md), and [`findConstant`](../a-f/findConstant.md).
