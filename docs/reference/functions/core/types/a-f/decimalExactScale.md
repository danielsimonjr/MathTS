# decimalExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
decimalExactScale(text: string): ExactScale | null
```

**See Also:** [`addExactScales`](addExactScales.md) · [`binaryExactScale`](binaryExactScale.md) · [`clearExactScaleNumberCache`](clearExactScaleNumberCache.md) · [`divideExactScales`](divideExactScales.md) · [`exactScaleNumberCacheSize`](exactScaleNumberCacheSize.md) · [`exactScaleOf`](exactScaleOf.md) · [`exactScaleToNumber`](exactScaleToNumber.md) · [`exactScalesEqual`](exactScalesEqual.md)
<!-- END GENERATED -->

The exact value of a decimal literal, as a rational scale.

## Details

- `decimalExactScale(text)` reads `[+-]digits[.digits][e[+-]exponent]` digit for digit and returns the `ExactScale` in lowest terms with a positive denominator: `"0.0254"` is `127/5000`, and `"1.6e2"` is `160`.
- The net decimal exponent (the written exponent minus the fractional digit count) must be a safe integer of magnitude at most 10,000; otherwise, or for any other text, the result is `null`.

## Examples

### Basic Examples

```ts
formatExactScale(decimalExactScale('0.0254')); // => "127/5000"
formatExactScale(decimalExactScale('1.6e2')); // => "160"
decimalExactScale('2*3'); // => null
```

## See Also

[`exactScaleOf`](exactScaleOf.md) reads a finite number through its printed decimal., [`formatExactScale`](formatExactScale.md) prints a scale back as text..
