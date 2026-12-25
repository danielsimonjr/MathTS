# Casoratian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
Casoratian(sequences: string | readonly string[], n: string | readonly [string, number | string], index?: string): string
```

**See Also:** [`ContinuedFractionK`](ContinuedFractionK.md) · [`DiscreteRatio`](../d-1/DiscreteRatio.md) · [`DiscreteShift`](../d-1/DiscreteShift.md) · [`RFixedPoints`](../r/RFixedPoints.md) · [`RStabilityConditions`](../r/RStabilityConditions.md)
<!-- END GENERATED -->

The Casoratian determinant of sequences, or of the solutions of a recurrence.

## Details

- `Casoratian(sequences, n)` computes the determinant `det [y_j(n + i*step)]` for 1 to 7 sequences in the index `n`; a step comes with the index as `['n', step]`.
- It is zero exactly when the sequences are linearly dependent.
- `Casoratian(reccurrence, func, index)` with a recurrence such as `a(n+2) = a(n+1) + a(n)` gives the Casoratian of a set of solutions, up to a constant factor.

## Examples

### Basic Examples

```ts
Casoratian(['2^n', '3^n'], 'n'); // => '6^n'
Casoratian('a(n+2) = a(n+1) + a(n)', 'a', 'n'); // => '(-1)^n'
```

## See Also

[`RSolve`](../r/RSolve.md), [`RSolveValue`](../r/RSolveValue.md), [`FindLinearRecurrence`](../f-1/FindLinearRecurrence.md).
