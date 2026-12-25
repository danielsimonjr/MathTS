# unitRowExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowExactScale(name: string): ExactScale | undefined
```

**See Also:** [`getUnitPrefix`](../g-m/getUnitPrefix.md) · [`getUnitRow`](../g-m/getUnitRow.md) · [`namedExactScale`](../n-r/namedExactScale.md) · [`readUnitScale`](../n-r/readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact scale of a built-in unit's row.

## Details

- `unitRowExactScale(name)` evaluates the scale expression of the built-in unit `name` — unprefixed — into an exact rational, or returns `undefined` for an unknown name or alias.
- The value is exact: `psi` is `8896443230521/1290320000`, the double nearest `0.45359237 × 9.80665 / 0.0254²`, rounded once at the end, never in three float steps.
- The evaluation is memoized by name; `readUnitScale` parses the expression on the first call and `namedExactScale` reads its registry names.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(unitRowExactScale('inch')); // => '127/5000'
unitRowValue('psi'); // => 6894.757293168362
```

## See Also

[`unitRowValue`](unitRowValue.md) rounds the scale to a double, [`getUnitRow`](../g-m/getUnitRow.md) exposes the row, and [`readUnitScale`](../n-r/readUnitScale.md) parses the expression form.
