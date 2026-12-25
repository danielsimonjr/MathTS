# jacobian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobian(exprs: VectorField, vars: number[]): f64[][]
jacobian(exprs: string[], vars: string[]): string[][]
jacobian(exprs: string[], vars: string[], scope: Record<string, f64>): f64[][]
jacobian(exprs: string[] | VectorField, vars: string[] | number[], scope?: Record<string, f64>): f64[][] | string[][]
```

**See Also:** [`directionalDerivative`](../d-2/directionalDerivative.md) · [`divergence`](../d-2/divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`laplacian`](laplacian.md) · [`limit`](limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The Jacobian matrix of a vector field.

## Details

- `jacobian(exprs, vars, scope?)` builds the matrix of first partials; without `scope` the entries are derivative texts, with it the numeric values at the point.

## Examples

### Basic Examples

```ts
jacobian(['x*y', 'x - y'], ['x', 'y']); // => [['y', 'x'], ['1', '-1']]
```

### Scope

```ts
jacobian(['x*y', 'x - y'], ['x', 'y'], { x: 2, y: 3 }); // => [[3.0000000000492593, 2.00000000064963], [1.000000000010252, -1.0000000001767855]]
```

### See Also

`[gradientSymbolic](../g-h/gradientSymbolic.md)`, `[hessian](../g-h/hessian.md)`, `[curl](../c-2/curl.md)`
