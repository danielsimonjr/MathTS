# gradientSymbolic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
gradientSymbolic(expr: string, vars: string[]): string[]
gradientSymbolic(expr: string, vars: string[], scope: Record<string, f64>): f64[]
gradientSymbolic(expr: string, vars: string[], scope?: Record<string, f64>): string[] | f64[]
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](../j-l/jacobian.md) · [`laplacian`](../j-l/laplacian.md) · [`limit`](../j-l/limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The gradient of an expression.

## Details

- `gradientSymbolic(expr, vars, scope?)` differentiates the expression by each variable; without `scope` the result holds the derivative texts, with it the numeric values.

## Examples

### Basic Examples

```ts
gradientSymbolic('x^2*y', ['x', 'y']); // => ['2 * y * x', 'x ^ 2']
```

## See Also

[`jacobian`](../j-l/jacobian.md), [`laplacian`](../j-l/laplacian.md), [`directionalDerivative`](../d-2/directionalDerivative.md).
