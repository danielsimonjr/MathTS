# LaplacianPDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-source-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-source-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
LaplacianPDETerm(vars: PDEVariablesInput): PDETermDescriptor
```

**See Also:** [`ReactionPDETerm`](../p-r/ReactionPDETerm.md) · [`SourcePDETerm`](../s-w/SourcePDETerm.md)
<!-- END GENERATED -->

Wolfram-style Laplacian term descriptor `∇²u`.

## Details

- `LaplacianPDETerm(vars)` builds a frozen descriptor with `kind: 'LaplacianPDETerm'`; the sign is the operator itself, so `LaplacianPDETerm(vars)` equals `DiffusionPDETerm(vars, -1)` with the coefficient sign folded in.
- The `symbolicForm` is `Inactive[Div][Inactive[Grad][u, {x, y}], {x, y}]` in 2-D.

## Examples

### Basic Examples

```ts
const d = LaplacianPDETerm(['u', ['x', 'y']]);
d.kind; // => 'LaplacianPDETerm'
d.coefficient; // => 1
```

## See Also

[`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) carries the diffusion coefficient that the Laplacian folds, and [`PoissonPDEComponent`](../p-r/PoissonPDEComponent.md) composes it with a source.
