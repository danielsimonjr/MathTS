# DiscreteRatio

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteRatio(f: string, ...shifts: readonly ShiftSpec[]): string
```

**See Also:** [`Casoratian`](../c-1/Casoratian.md) · [`ContinuedFractionK`](../c-1/ContinuedFractionK.md) · [`DiscreteShift`](DiscreteShift.md) · [`RFixedPoints`](../r/RFixedPoints.md) · [`RStabilityConditions`](../r/RStabilityConditions.md)
<!-- END GENERATED -->

The ratio of shifted values of a sequence.

## Details

- `DiscreteRatio(f, shifts)` returns `f(n + step)/f(n)`, simplified; factorials, binomials and powers cancel.
- `shifts` follows `DiscreteShift`: one or more indices, each `'n'`, `['n', count]` or `['n', count, step]`; a count `k` takes the ratio `k` times.

## Examples

### Basic Examples

```ts
DiscreteRatio('factorial(n)', 'n'); // => 'n + 1'
DiscreteRatio('2^(n^2)', ['n', 2]); // => '4'
```

## See Also

[`DiscreteShift`](DiscreteShift.md), [`DifferenceDelta`](DifferenceDelta.md), [`FindLinearRecurrence`](../f-1/FindLinearRecurrence.md).
