# reducePDEModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/reduce-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/reduce-model.ts)

**Surfaces:** functions export

**Usage**

```ts
reducePDEModel(model: FEModelView | PDEModelView, options?: PDEReduceOptions): ReducedStructuralModel | ReducedThermalModel
```

<!-- END GENERATED -->

Reduces a structural or thermal model to a compact ROM.

## Details

- `reducePDEModel(model, options?)` builds the reduced-order model via Craig–Bampton component-mode synthesis and returns a `ReducedStructuralModel` (`kind`, `K`, `M`, `C`) or `ReducedThermalModel`.
- The reduced matrices stand for the selected structural region, and `romInterface` is the per-region handle the reduction consumes.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
const r = reducePDEModel(m);
r.kind; // => 'ReducedStructuralModel'
```

## See Also

[`romInterface`](romInterface.md) scopes the reduction, and [`femodel`](../e-f/femodel.md).
