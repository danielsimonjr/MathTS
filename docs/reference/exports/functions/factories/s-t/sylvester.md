# sylvester

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-17.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-17.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
sylvester(Matrix, Matrix, Matrix)
sylvester(Array, Matrix, Matrix)
sylvester(Array, Array, Matrix)
sylvester(Array, Matrix, Array)
sylvester(Matrix, Array, Matrix)
sylvester(Matrix, Array, Array)
sylvester(Matrix, Matrix, Array)
sylvester(Array, Array, Array)
```

**See Also:** [`rotate`](../m-r/rotate.md)
<!-- END GENERATED -->

Solution `X` of the Sylvester equation `A·X + X·B = C`.

## Details

- `sylvester(A, B, C)` takes square `A` (n×n) and `B` (m×m) and the appropriately sized `C` (n×m) and returns `X` in the storage of the input.
- The solver forms the system over the Kronecker product of the two sides, so the cost grows with the product of the two dimensions; the special case `B = A'` is the Lyapunov equation ([`lyap`](../i-l/lyap.md)).
- A scalar multiple of the identity on both sides keeps the shape of `C` scaled, so the solution of the diagonal pair above generalizes entry-wise.

## Examples

### Basic Examples

```ts
sylvester([[1]], [[1]], [[2]]); // => [[1]]
```

## See Also

[`lyap`](../i-l/lyap.md) is the adjoint special case, and [`lup`](../i-l/lup.md) factors the sides this solver builds.
