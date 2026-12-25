# readUnitScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
readUnitScale(expression: string): ExactScale
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowExactScale`](unitRowExactScale.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact value of a scale expression over the unit-table named scales.

## Details

- `readUnitScale(expression)` is `readScaleExpression` with the named-scale resolver of the unit table, so names such as `foot`, `lbf` or `standard_gravity` resolve recursively to their exact values.
- This is the form each built-in unit row states its scale in.

## Examples

### Basic Examples

```ts
formatExactScale(readUnitScale('5280*foot')); // => "201168/125"
formatExactScale(readUnitScale('pi/180')); // => "1/180*pi"
```

## See Also

[`readScaleExpression`](readScaleExpression.md) takes an explicit resolver instead., [`namedExactScale`](../m-q/namedExactScale.md) resolves a single name., [`unitRowExactScale`](unitRowExactScale.md) reads one unit row’s scale..
