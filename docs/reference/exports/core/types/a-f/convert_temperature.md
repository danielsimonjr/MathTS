# convert_temperature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
convert_temperature(val: number, old_scale: string, new_scale: string): number
convert_temperature(val: Float64Array, old_scale: string, new_scale: string): Float64Array
convert_temperature(val: readonly number[], old_scale: string, new_scale: string): number[]
convert_temperature(val: NumericArrayInput, old_scale: string, new_scale: string): NumericArrayInput
```

**See Also:** [`constantPrecision`](constantPrecision.md) · [`constantUnit`](constantUnit.md) · [`find`](find.md) · [`findConstant`](findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Convert a temperature between Celsius, Kelvin, Fahrenheit and Rankine scales.

## Details

- Scale names are matched case-insensitively, with the short forms `'C'`, `'K'`, `'F'` and `'R'` accepted.
- Scalars, arrays and `Float64Array`s are converted; arrays keep their shape and `Float64Array`s the output type.
- An unsupported scale name throws `RangeError`; a non-numeric input throws `TypeError`.

## Examples

### Basic Examples

```ts
convert_temperature(0, 'C', 'F'); // => 32
convert_temperature(32, 'F', 'K'); // => 273.15
```

### Scope

```ts
convert_temperature([100, 200], 'C', 'K'); // => [373.15, 473.15]
```

### Applications

```ts
const samples = new Float64Array([32, 212]);
const celsius = convert_temperature(samples, 'F', 'C');
celsius instanceof Float64Array; // => true
Array.from(celsius); // => [0, 100]
```

## See Also

[`Quantity`](../n-r/Quantity.md), [`toSI`](../s-v/toSI.md), and [`lambda2nu`](../g-m/lambda2nu.md).
