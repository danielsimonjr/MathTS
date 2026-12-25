# divergence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
divergence(exprs: string[], vars: string[]): string
divergence(exprs: string[], vars: string[], scope: Record<string, f64>): f64
divergence(exprs: string[], vars: string[], scope?: Record<string, f64>): f64 | string
```

**See Also:** [`directionalDerivative`](directionalDerivative.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](../j-l/jacobian.md) · [`laplacian`](../j-l/laplacian.md) · [`limit`](../j-l/limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The divergence of a vector field.

## Details

- `divergence(exprs, vars, scope?)` sums the partial derivatives of the field components along their variables; without `scope` the result is an expression text, with it a number.
- The components and the variable names match in length.

## Examples

### Basic Examples

```ts
divergence(['x', 'y', 'z'], ['x', 'y', 'z']); // => '3'
```

## See Also

[`curl`](../c-2/curl.md), [`vectorPotential`](../t-z/vectorPotential.md), [`laplacian`](../j-l/laplacian.md).
