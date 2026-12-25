# ratioExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
ratioExactScale(num: number | bigint, den?: number | bigint): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

The exact rational `num/den`, as a scale.

## Details

- `ratioExactScale(num, den)` converts the operands to bigints and returns the exact ratio, in lowest terms with a positive denominator; a negative denominator is normalized onto the numerator.
- A zero denominator throws `RangeError`.
- The rational part carries no irrational powers.

## Examples

### Basic Examples

```ts
formatExactScale(ratioExactScale(22, 7)); // => "22/7"
formatExactScale(ratioExactScale(6n, 4n)); // => "3/2"
```

## See Also

[`exactScaleOf`](../a-f/exactScaleOf.md) reads a JavaScript number through its decimal., [`binaryExactScale`](../a-f/binaryExactScale.md) reads the double itself., [`powerExactScale`](../m-q/powerExactScale.md) raises the ratio to a power., [`formatExactScale`](../a-f/formatExactScale.md) prints the ratio..
