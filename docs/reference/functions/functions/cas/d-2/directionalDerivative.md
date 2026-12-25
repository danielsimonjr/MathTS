# directionalDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
directionalDerivative(expr: string, vars: string[], direction: f64[], scope: Record<string, f64>): f64
```

**See Also:** [`divergence`](divergence.md) · [`gradientSymbolic`](../g-h/gradientSymbolic.md) · [`integrate`](../i-1/integrate.md) · [`jacobian`](../j-l/jacobian.md) · [`laplacian`](../j-l/laplacian.md) · [`limit`](../j-l/limit-2.md) · [`partialDerivative`](../p-q/partialDerivative.md)
<!-- END GENERATED -->

The derivative of a field along a direction.

## Details

- `directionalDerivative(expr, vars, direction, scope?)` normalizes the direction vector and returns the directional derivative; with `scope` the value is a number, without it an expression.
- `scope` maps each variable to a value.

## Examples

### Basic Examples

```ts
directionalDerivative('x*y*z', ['x', 'y', 'z'], [1, 1, 1], { x: 1, y: 2, z: 3 }); // => 6.350852961204408
```

## See Also

[`gradientSymbolic`](../g-h/gradientSymbolic.md), [`partialDerivative`](../p-q/partialDerivative.md), [`jacobian`](../j-l/jacobian.md).
