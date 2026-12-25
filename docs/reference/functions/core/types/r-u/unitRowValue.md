# unitRowValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowValue(name: string): number | undefined
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowExactScale`](unitRowExactScale.md)
<!-- END GENERATED -->

The double a built-in unit’s scale rounds to.

## Details

- `unitRowValue(name)` is the exact scale of the row of `name` rounded once by `exactScaleToNumber` — this is the multiplier `Unit` builds its conversions from, so a row’s double and the exact scale never disagree.
- The result is undefined for an unknown name.

## Examples

### Basic Examples

```ts
unitRowValue('inch'); // => 0.0254
unitRowValue('furlong'); // => 201.168
unitRowValue('fortnight'); // => undefined
```
