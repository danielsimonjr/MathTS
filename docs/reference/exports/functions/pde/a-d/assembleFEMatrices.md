# assembleFEMatrices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-assembly/assemble.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-assembly/assemble.ts)

**Surfaces:** functions export

**Usage**

```ts
assembleFEMatrices(model: PDEModelView | FEModelView, nullspaceOrOpts: 'none' | 'nullspace' | 'stiff-spring' | PDEAssembleInternalOptions = 'nullspace'): PDEFEMatrices
```

<!-- END GENERATED -->

Assembles the finite-element matrices of a model.

## Details

- `assembleFEMatrices(model, nullspaceOrOpts?)` returns the matrices `{ K, A, M, D, F }` (stiffness from `c`, reaction from `a`, mass from `m`, damping from `d`, load from `f`) over the assembled mesh; the second argument selects the nullspace (`'none'`, `'nullspace'`, `'stiff-spring'`) treatment or internal assemble options.
- Dirichlet lifting is applied before the matrices are returned, matching the solver's interior form ([`solvepde`](../s-w/solvepde.md) consumes the same assembly).

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
const r = assembleFEMatrices(m);
Object.keys(r).slice(0, 5).join(','); // => 'K,A,M,D,F'
```

## See Also

[`solvepde`](../s-w/solvepde.md) runs the full solve on these matrices, and [`romInterface`](../p-r/romInterface.md) reduces them.
