# findInitialConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/model-views.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/model-views.ts)

**Surfaces:** functions export

**Usage**

```ts
findInitialConditions(modelOrList: PDEModelView | readonly PDEInitialCondition[], regionType?: PDERegionTypeInput, regionID?: number | number[]): PDEInitialCondition | undefined
```

**See Also:** [`findBoundaryConditions`](findBoundaryConditions.md) · [`findCoefficients`](findCoefficients.md)
<!-- END GENERATED -->

Reads back the recorded initial condition of a region.

## Details

- `findInitialConditions(model, regionType?, regionID?)` walks `model.InitialConditions` and returns the last condition covering the query, or `undefined` when no assignment matches.
- Also accepts a raw `PDEInitialCondition[]` instead of a model; any other argument throws `TypeError`.
- A `PDEInitialCondition` carries `u0` (and `ut0` for the waveform form) plus the `RegionType` and `RegionID` scope it was recorded for.

## Examples

### Basic Examples

```ts
const m = createpde(1);
setInitialConditions(m, 2);
const ic = findInitialConditions(m);
ic.u0; // => 2
```

## See Also

[`setInitialConditions`](../s-w/setInitialConditions.md) writes the conditions, and [`findBoundaryConditions`](findBoundaryConditions.md) is the boundary reader.
