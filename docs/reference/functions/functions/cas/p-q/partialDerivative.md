# partialDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
partialDerivative(expr: string, varName: string, scope: Record<string, f64>): f64
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](../j-l/jacobian.md) · [`laplacian`](../j-l/laplacian.md) · [`limit`](../j-l/limit-2.md)
<!-- END GENERATED -->

One partial derivative of an expression.

## Details

- `partialDerivative(expr, varName, scope)` differentiates by one variable; `scope` must give a value to each variable and the derivative is evaluated there, so the result is a number.

## Examples

### Basic Examples

```ts
partialDerivative('x^2*y', 'x', { x: 2, y: 3 }); // => 12.000000000641126
```

## See Also

[`D`](../d-1/D.md), [`gradientSymbolic`](../g-h/gradientSymbolic.md), [`directionalDerivative`](../d-2/directionalDerivative.md).
