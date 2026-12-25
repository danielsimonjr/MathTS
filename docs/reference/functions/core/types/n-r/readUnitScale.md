# readUnitScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
readUnitScale(expression: string): ExactScale
```

**See Also:** [`getUnitPrefix`](../g-m/getUnitPrefix.md) · [`getUnitRow`](../g-m/getUnitRow.md) · [`namedExactScale`](namedExactScale.md) · [`unitPrefixExactScale`](../s-v/unitPrefixExactScale.md) · [`unitRowExactOffset`](../s-v/unitRowExactOffset.md) · [`unitRowExactScale`](../s-v/unitRowExactScale.md) · [`unitRowValue`](../s-v/unitRowValue.md)
<!-- END GENERATED -->

Parse a unit-table scale expression.

## Details

- `readUnitScale(expression)` parses the expression over the `NAMED_SCALES` registry — the exact form every `UnitRow.scale` is written in — so `'lbf/inch^2'` and `'648000*astronomical_unit/pi'` parse to their exact rationals.
- A unit defined in terms of others cites its definition instead of a decimal, so no hand-rounded literal can drift from its definition.
- An unknown name or an unparseable expression throws; [`namedExactScale`](namedExactScale.md) is the forgiving single-name form.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(readUnitScale('lbf/inch^2')); // => '8896443230521/1290320000'
formatExactScale(readUnitScale('648000*astronomical_unit/pi')); // => '96939420213600000*pi^-1'
```

## See Also

[`readScaleExpression`](readScaleExpression.md) is the same parser with a caller-provided resolver, and [`namedExactScale`](namedExactScale.md) reads the registry names.
