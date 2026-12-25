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

Write an exact scale as text: a rational with each irrational factor.

## Details

- The rational part is `num` when the denominator is 1, and `num/den` otherwise. Each irrational factor follows after `*`, as `name` for the power 1 and `name^k` otherwise; the powers follow the fixed order of the registry (`pi` before `ln2`).
- `formatExactScale` is the inverse reading of the scale grammar that `readScaleExpression` parses.

## Examples

### Basic Examples

```ts
formatExactScale(readUnitScale('pi/180')); // => "1/180*pi"
formatExactScale(readUnitScale('1/(2*pi)')); // => "1/2*pi^-1"
```

## See Also

[`readScaleExpression`](../r-u/readScaleExpression.md) parses such text back to a scale., [`readUnitScale`](../r-u/readUnitScale.md) parses with the unit table names resolved., [`exactScaleToNumber`](exactScaleToNumber.md) rounds the scale to a double instead..
