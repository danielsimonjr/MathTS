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

Hold the left and right edges of a unit square at 0 and 10 volts. The potential varies linearly across the square, so its center is at 5 volts.

```ts
const model = femodel({
  AnalysisType: 'electrostatic',
  Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] },
  MaterialProperties: materialProperties({ RelativePermittivity: 2, VacuumPermittivity: 1 }),
});
model.EdgeBC[4] = edgeBC({ ElectricPotential: 0 });
model.EdgeBC[2] = edgeBC({ ElectricPotential: 10 });
model.generateMesh({ Hmax: 0.25 });
const solution = solveFEModel(model);
solution.interpolateSolution(0.5, 0.5); // => 5
```

## See Also

[`femodel`](../e-f/femodel.md) builds the model, and [`solvepde`](solvepde.md) is the general-PDE entry.
