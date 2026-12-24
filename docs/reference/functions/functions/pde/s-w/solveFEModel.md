# solveFEModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/solve-pde.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/solve-pde.ts)

**Surfaces:** functions export

**Usage**

```ts
solveFEModel(model: FEModelView | PDEModelView, tlistOrRange?: number[] | [number, number]): StationaryResults | TimeDependentResults | EigenResults
```

**See Also:** [`solvepde`](solvepde.md)
<!-- END GENERATED -->

Solves an `FEModel` or `PDEModelView` (MATLAB `solve`).

## Details

- `solveFEModel(model, tlistOrRange?)` dispatches on the analysis type: a `PDEModel` view solves like [`solvepde`](solvepde.md), an `FEModel` runs its physics (`thermalSteady`, `structuralStatic`, ...) and returns the matching results class.
- A stationary range `[a, b]` or a transient `tlist` array reaches the same time integrators as `solvepde`.

## Examples

### Basic Examples

```ts
const f = femodel();
f.AnalysisType; // => 'thermalSteady'
```

## See Also

[`femodel`](../e-f/femodel.md) builds the model, and [`solvepde`](solvepde.md) is the general-PDE entry.
