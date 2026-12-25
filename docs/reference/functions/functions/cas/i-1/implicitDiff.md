# implicitDiff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
implicitDiff(expr: string, x: string, y: string, scope: Record<string, f64>): f64
```

**See Also:** [`solve`](../s-1/solve-2.md) · [`solveExact`](../s-1/solveExact.md) · [`summation`](../s-2/summation.md) · [`symbolicProduct`](../s-3/symbolicProduct.md) · [`toRadicals`](../t-z/toRadicals-2.md)
<!-- END GENERATED -->

dy/dx of an implicit equation at a point.

## Details

- `implicitDiff(F, x, y, scope)` computes `-(dF/dx)/(dF/dy)` at the scope point by the implicit function theorem.
- `scope` gives a value to each variable; the result is a number.
- Throws when `dF/dy` is 0 at the point, so the theorem does not apply.

## Examples

### Basic Examples

```ts
implicitDiff('x^2 + y^2 - 25', 'x', 'y', { x: 3, y: 4 }); // => -0.7500000002683039
```

### See Also

`[partialDerivative](../p-q/partialDerivative.md)`, `[D](../d-1/D.md)`, `[Dt](../d-1/Dt.md)`
