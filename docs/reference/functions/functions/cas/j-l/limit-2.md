# limit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
limit(expr: string, varName: string, value: f64, dir?: 'left' | 'right'): f64
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](jacobian.md) · [`laplacian`](laplacian.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The numeric limit (lowercase name).

## Details

- `limit(expr, variable, value, dir?)` evaluates the limit numerically: a number, `Infinity`, `-Infinity`, or `NaN` when the two sides disagree; `dir` is `'left'`, `'right'`, or omitted for both.

## Examples

### Basic Examples

```ts
limit('sin(x)/x', 'x', 0); // => 1
limit('abs(x)/x', 'x', 0); // => NaN
```

### See Also

`[Limit](Limit.md)`, `[DiscreteLimit](../d-1/DiscreteLimit.md)`, `[MaxLimit](../m/MaxLimit.md)`, `[MinLimit](../m/MinLimit.md)`
