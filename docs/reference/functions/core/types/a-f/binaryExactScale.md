# binaryExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
binaryExactScale(x: number): ExactScale
```

**See Also:** [`addExactScales`](addExactScales.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`decimalExactScale`](decimalExactScale.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

The exact binary value of a finite double, as a rational scale.

## Details

- `binaryExactScale(x)` reads the bits of the IEEE-754 double `x` and returns the exact rational `mantissa x 2^exponent`, in lowest terms with a positive denominator.
- This is the value the computed double holds: `0.1` is `3602879701896397/36028797018963968`. [`exactScaleOf`](exactScaleOf.md) reads the decimal `0.1` was written as, which is `1/10`.
- The zero double returns the zero scale; a non-finite input throws `RangeError`.

## Examples

### Basic Examples

```ts
formatExactScale(binaryExactScale(0.1)); // => "3602879701896397/36028797018963968"
exactScaleToNumber(binaryExactScale(1 / 3)); // => 0.3333333333333333
```

## See Also

[`exactScaleOf`](exactScaleOf.md) reads the decimal a number was written as instead., [`exactScaleToNumber`](exactScaleToNumber.md) rounds a scale back to a double., [`decimalExactScale`](decimalExactScale.md) parses a decimal literal..
