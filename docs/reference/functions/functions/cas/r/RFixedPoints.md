# RFixedPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
RFixedPoints(equations: string | readonly string[], functions: string | readonly string[], variable: string): string[][]
```

**See Also:** [`Casoratian`](../c-1/Casoratian.md) · [`ContinuedFractionK`](../c-1/ContinuedFractionK.md) · [`DiscreteRatio`](../d-1/DiscreteRatio.md) · [`DiscreteShift`](../d-1/DiscreteShift.md) · [`RStabilityConditions`](RStabilityConditions.md)
<!-- END GENERATED -->

The fixed points of autonomous recurrences.

## Details

- `RFixedPoints(equations, functions, variable)` returns one list of exact values per fixed point, in the order of the functions; complex fixed points are included, and a free value keeps the name of its sequence.
- The equations hold no index in their coefficients.

## Examples

### Basic Examples

```ts
RFixedPoints('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n'); // => [['0'], ['1 - 1/r']]
```

## See Also

[`RStabilityConditions`](RStabilityConditions.md), [`RSolve`](RSolve.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
