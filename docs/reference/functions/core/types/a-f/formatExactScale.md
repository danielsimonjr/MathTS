# formatExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
formatExactScale(s: ExactScale): string
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md)
<!-- END GENERATED -->

Print an exact scale as text.

## Details

- `formatExactScale(s)` prints the reduced fraction — `num` alone when the denominator is 1, `num/den` otherwise — then one `*name` or `*name^k` term per irrational factor.
- The names are the registry keys `pi` and `ln2`; the output is the same shape the scale-expression parser (`readScaleExpression`) reads back.
- The text is diagnostic output, not a parse target for units: `readUnitScale` reads the unit-table expressions.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(ratioExactScale(22, 7)); // => '22/7'
formatExactScale(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => '1/180*pi'
formatExactScale(namedIrrationalScale('ln2')); // => '1*ln2'
```

## See Also

[`readScaleExpression`](../r-u/readScaleExpression.md) parses that shape back, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds the scale to a double.
