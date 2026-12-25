# hessian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/symbolic-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/symbolic-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
hessian(f: string, x: readonly string[]): string[][]
hessian(f: Parameters<typeof numericHessian>[0], x: readonly number[], h?: number): number[][]
hessian(f: Parameters<typeof numericHessian>[0], x: Parameters<typeof numericHessian>[1], h?: number): ReturnType<typeof numericHessian>
hessian(f: unknown, x: unknown, h?: number): unknown
```

**See Also:** [`ArcCurvature`](../a-1/ArcCurvature.md) · [`Normalize`](../n-o/Normalize.md) · [`potential`](../p-q/potential.md) · [`vectorPotential`](../t-z/vectorPotential.md)
<!-- END GENERATED -->

The Hessian matrix of an expression.

## Details

- `hessian(expr, vars)` returns the matrix of second partial derivatives, in the order of the variables.

## Examples

### Basic Examples

```ts
hessian('x^2*y', ['x', 'y']); // => [['2 * y', '2 * x'], ['2 * x', '0']]
```

## See Also

[`jacobian`](../j-l/jacobian.md), [`laplacian`](../j-l/laplacian.md), [`gradientSymbolic`](gradientSymbolic.md).
