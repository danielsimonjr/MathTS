# setInitialConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/pde-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/pde-model.ts)

**Surfaces:** functions export

**Usage**

```ts
setInitialConditions(model: PDEModel, u0: PDEInitialValue | StationaryResults | TimeDependentResults, ut0OrOptions?: PDEInitialValue | PDEInitialConditionOptions, regionTypeArg?: PDERegionTypeInput, regionIDArg?: number | number[]): PDEInitialCondition
```

**See Also:** [`applyBoundaryCondition`](../a-d/applyBoundaryCondition.md) · [`createpde`](../a-d/createpde.md) · [`specifyCoefficients`](specifyCoefficients.md)
<!-- END GENERATED -->

Sets the initial values of a transient model.

## Details

- `setInitialConditions(model, u0)` records `{ u0, RegionType: 'All', RegionID: [] }` on `model.InitialConditions`; `u0` may be a number, an array (one value per coupled equation), a function of the location, or a previous results object.
- `setInitialConditions(model, u0, ut0)` supplies the initial velocity `ut0` for the waveform `m ∂²u/∂t²` term; the region-scoped form moves those two arguments to `regionType`, `regionID`.
- Passing a previous `StationaryResults` or `TimeDependentResults` as `u0` warm-starts a transient simulation: the interpolant of those results supplies the initial values per node.
- Returns the recorded `PDEInitialCondition`; [`findInitialConditions`](../e-f/findInitialConditions.md) reads the list back.

## Examples

### Basic Examples

```ts
const m = createpde(1);
const ic = setInitialConditions(m, 2);
JSON.stringify(ic); // => '{"u0":2,"RegionType":"All","RegionID":[]}'
m.InitialConditions.length; // => 1
```

## See Also

[`findInitialConditions`](../e-f/findInitialConditions.md), and [`cellIC`](../a-d/cellIC.md), [`edgeIC`](../e-f/edgeIC.md), [`faceIC`](../e-f/faceIC.md), [`vertexIC`](vertexIC.md) for the descriptor form.
