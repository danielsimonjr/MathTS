# femodel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-model.ts)

**Surfaces:** functions export

**Usage**

```ts
femodel(options?: FEModelOptions): FEModel
```

<!-- END GENERATED -->

Creates an `FEModel` for a physics analysis type (MATLAB R2023b+ `femodel`).

## Details

- `femodel(options?)` returns an `FEModel`; `options.AnalysisType` selects the physics: `thermalSteady` (default), `thermalTransient`, `structuralStatic`, `structuralModal`, `structuralTransient`, electrostatic, DC conduction, or a `general` PDE analysis with `NumEquations`.
- `options.Geometry` accepts a `PDEGeometry`, a shape descriptor, a decomposed geometry matrix, STL/OBJ bytes or another model-attachable source, attached at construction.
- `options.MaterialProperties` carries region-wise material data, and `StefanBoltzmannConstant` sets the radiation constant for thermal radiation.
- An unrecognized geometry source throws `fegeometry: unsupported geometry source` at construction.

## Examples

### Basic Examples

```ts
femodel().AnalysisType; // => 'thermalSteady'
femodel({ AnalysisType: 'structuralStatic' }).AnalysisType; // => 'structuralStatic'
```

### Properties and Relations

```ts
femodel({ AnalysisType: 'structuralStatic' }).kind; // => 'FEModel'
```

## See Also

[`solveFEModel`](../s-w/solveFEModel.md) solves the model, [`materialProperties`](../m-n/materialProperties.md) sets region materials, and [`reducePDEModel`](../p-r/reducePDEModel.md) reduces a structural model.
