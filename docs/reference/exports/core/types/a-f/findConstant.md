# findConstant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findConstant(sub?: string | null): string[]
```

**See Also:** [`constantPrecision`](constantPrecision.md) · [`constantUnit`](constantUnit.md) · [`convert_temperature`](convert_temperature.md) · [`find`](find.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Search CODATA 2022 constant keys by case-insensitive substring.

## Details

- The names are SciPy-compatible keys across the 355 constants of the current table, for example `'electron mass energy equivalent'`.
- Omitting the argument, or passing `null`, returns every current key.
- A non-string, non-`null` argument throws `TypeError`.

## Examples

### Basic Examples

```ts
findConstant('electron mass').length; // => 12
```

### Scope

```ts
findConstant(null).length; // => 355
findConstant('not a constant'); // => []
```

## See Also

[`value`](../s-v/value.md), [`constantUnit`](constantUnit.md), and [`constantPrecision`](constantPrecision.md).
