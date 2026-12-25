# DifferenceDelta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/difference-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/difference-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferenceDelta(expr: string, n: string, order = 1, step: number | string = 1): string
```

**See Also:** [`DifferenceQuotient`](DifferenceQuotient.md)
<!-- END GENERATED -->

The forward difference of an expression in its index.

## Details

- `DifferenceDelta(expr, n, order?, step?)` returns the `order`-th forward difference `f(n + h) - f(n)` (repeated `order` times), simplified.
- `order` defaults to 1; `step` is the step `h`, a number or an expression, default 1.

## Examples

### Basic Examples

```ts
DifferenceDelta('n^2', 'n'); // => '2*n + 1'
DifferenceDelta('n^2', 'n', 1, 'h'); // => 'h*(2*n + h)'
```

## See Also

[`DifferenceQuotient`](DifferenceQuotient.md), [`DiscreteShift`](DiscreteShift.md), [`DiscreteRatio`](DiscreteRatio.md).
