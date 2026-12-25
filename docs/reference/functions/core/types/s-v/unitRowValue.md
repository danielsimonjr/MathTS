# unitRowValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowValue(name: string): number | undefined
```

**See Also:** [`getUnitPrefix`](../g-m/getUnitPrefix.md) · [`getUnitRow`](../g-m/getUnitRow.md) · [`namedExactScale`](../n-r/namedExactScale.md) · [`readUnitScale`](../n-r/readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowExactScale`](unitRowExactScale.md)
<!-- END GENERATED -->

The double a built-in unit's scale rounds to.

## Details

- `unitRowValue(name)` returns `exactScaleToNumber` of the row's exact scale, or `undefined` for an unknown name.
- The rounding happens once, from the exact rational, so a row's double cannot drift from its defining expression.
- `unitRowValue('inch')` is `0.0254`; a row scale that carries an irrational factor (the parsec) still rounds to one double.

## Options

- None.

## Examples

### Basic Examples

```ts
unitRowValue('inch'); // => 0.0254
unitRowValue('nope') === undefined; // => true
```

## See Also

[`unitRowExactScale`](unitRowExactScale.md) keeps the value exact, and [`getUnitRow`](../g-m/getUnitRow.md) exposes the row the value comes from.
