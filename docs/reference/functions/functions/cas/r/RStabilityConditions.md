# RStabilityConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
RStabilityConditions(equations: string | readonly string[], functions: string | readonly string[], variable: string, point?: ReadonlyArray<string | number>): StabilityCondition[]
```

**See Also:** [`Casoratian`](../c-1/Casoratian.md) · [`ContinuedFractionK`](../c-1/ContinuedFractionK.md) · [`DiscreteRatio`](../d-1/DiscreteRatio.md) · [`DiscreteShift`](../d-1/DiscreteShift.md) · [`RFixedPoints`](RFixedPoints.md)
<!-- END GENERATED -->

Stability conditions of the fixed points of recurrences.

## Details

- `RStabilityConditions(equations, functions, variable, point?)` returns one record `{ point, conditions, stable }` per fixed point; `conditions` are inequalities that hold together exactly when the point is asymptotically stable in the linear approximation, from Jury's criterion for the characteristic polynomial of the Jacobian.
- `point` selects one fixed point; the default takes all points of `RFixedPoints`. `stable` is `true`/`false` when the conditions hold no symbol, else `null`.
- The parameters count as real.

## Examples

### Basic Examples

```ts
RStabilityConditions('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n'); // => [{ point: ['0'], conditions: ['1 - r > 0', 'r + 1 > 0'], stable: null }, { point: ['1 - 1/r'], conditions: ['r - 1 > 0', '3 - r > 0'], stable: null }]
```

## See Also

[`RFixedPoints`](RFixedPoints.md), [`RSolve`](RSolve.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
