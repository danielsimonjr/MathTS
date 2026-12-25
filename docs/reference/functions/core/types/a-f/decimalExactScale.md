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

The exact value of a decimal literal.

## Details

- `decimalExactScale(text)` parses a decimal literal — an optional sign, digits, an optional fraction and exponent (`'0.0254'`, `'1.602176634e-19'`) — digit for digit into an exact rational.
- Text that is not a decimal literal returns `null`; a name like `pi` is not read here.
- The exponent may shift the value up to 10,000 decimal places either way; larger inputs return `null` so no unbounded power of 10 is built.
- Every nonzero result is reduced to lowest terms with a positive denominator.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(decimalExactScale('0.0254')); // => '127/5000'
formatExactScale(decimalExactScale('4')); // => '4'
```

### Properties & Relations

A name parses as `null` here, because a name is not a decimal literal:

```ts
decimalExactScale('inch') === null; // => true
decimalExactScale('-1.5e-3') !== null; // => true
```

## See Also

[`exactScaleOf`](exactScaleOf.md) reads a JavaScript number through its shortest round-trip decimal, and [`readScaleExpression`](../n-r/readScaleExpression.md) parses full scale expressions.
