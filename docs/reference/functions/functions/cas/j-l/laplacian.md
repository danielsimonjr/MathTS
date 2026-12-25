# laplacian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
laplacian(expr: string, vars: string[]): string
laplacian(expr: string, vars: string[], scope: Record<string, f64>): f64
laplacian(expr: string, vars: string[], scope?: Record<string, f64>): f64 | string
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](jacobian.md) · [`limit`](limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The Laplacian of a scalar field.

## Details

- `laplacian(expr, vars, scope?)` sums the second partials over the variable list; without `scope` an expression text, with it a number.

## Examples

### Basic Examples

```ts
laplacian('x^2 + y^2', ['x', 'y']); // => '4'
laplacian('exp(x)', ['x']); // => 'exp(x)'
```

### See Also

`[divergence](../d-2/divergence.md)`, `[gradientSymbolic](../g-h/gradientSymbolic.md)`, `[hessian](../g-h/hessian.md)`
