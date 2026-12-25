# DiscreteShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteShift(f: string, ...shifts: readonly ShiftSpec[]): string
```

**See Also:** [`Casoratian`](../c-1/Casoratian.md) · [`ContinuedFractionK`](../c-1/ContinuedFractionK.md) · [`DiscreteRatio`](DiscreteRatio.md) · [`RFixedPoints`](../r/RFixedPoints.md) · [`RStabilityConditions`](../r/RStabilityConditions.md)
<!-- END GENERATED -->

The shifted values of a sequence.

## Details

- `DiscreteShift(f, shifts)` shifts the index: `f(n + count*step)`.
- `shifts` is one or more indices, each `'n'`, `['n', count]` or `['n', count, step]`; a count can be a symbol.

## Examples

### Basic Examples

```ts
DiscreteShift('n^2', ['n', 2]); // => '(n + 2)^2'
```

## See Also

[`DiscreteRatio`](DiscreteRatio.md), [`DifferenceDelta`](DifferenceDelta.md), [`Casoratian`](../c-1/Casoratian.md).
