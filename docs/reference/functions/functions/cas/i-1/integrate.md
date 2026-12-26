# integrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
integrate(expr: string, varName?: string): string
integrate(expr: string, varName: string, a: string, b: string): string
integrate(expr: string, varName: string, a: f64, b: f64): f64
integrate(expr: string, varName: string, a: UnitInstance, b: UnitInstance): NumericOrUnit
integrate(expr: string, varName: string, a: NumericOrUnit, b: NumericOrUnit): NumericOrUnit
integrate(expr: (x: f64) => f64, a: f64, b: f64): f64
integrate(expr: (x: UnitInstance) => NumericOrUnit, a: UnitInstance, b: UnitInstance): NumericOrUnit
integrate(expr: (x: f64) => UnitInstance, a: f64, b: f64): NumericOrUnit
integrate(expr: (x: NumericOrUnit) => NumericOrUnit, a: NumericOrUnit, b: NumericOrUnit): NumericOrUnit
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`jacobian`](../j-l/jacobian.md) · [`laplacian`](../j-l/laplacian.md) · [`limit`](../j-l/limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The antiderivative of an expression, or a numeric integral.

## Details

- `integrate(expr, variable)` returns the antiderivative text; `integrate(fn, a, b)` integrates the numeric function numerically over the bounds.
- The definite numeric result is finite; RangeError otherwise.

## Examples

### Basic Examples

```ts
integrate('x^2', 'x'); // => 'x^3/3'
integrate((x) => Math.exp(-x * x), 0, 1); // => 0.7468241328124247
```

### Possible Issues

The antiderivative of `x*exp(x)` comes back with explicit coefficients:

```ts
integrate('x*exp(x)', 'x'); // => '1 * (x) * exp(x) - 1 * exp(x)'
```

## See Also

[`symbolicIntegral`](../s-3/symbolicIntegral.md), [`changeIntegrationVariable`](../c-1/changeIntegrationVariable.md), [`integrateByParts`](integrateByParts.md), [`LaplaceTransform`](../j-l/LaplaceTransform.md)
