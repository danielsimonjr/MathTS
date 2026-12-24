# findBoundaryConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/model-views.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/model-views.ts)

**Surfaces:** functions export

**Usage**

```ts
findBoundaryConditions(modelOrList: PDEModelView | readonly PDEBoundaryCondition[], regionType: PDERegionTypeInput, regionID: number | number[]): PDEBoundaryCondition[]
```

**See Also:** [`findCoefficients`](findCoefficients.md) · [`findInitialConditions`](findInitialConditions.md)
<!-- END GENERATED -->

Reads back the recorded boundary conditions of a region.

## Details

- `findBoundaryConditions(model, regionType, regionID)` returns every recorded condition whose region covers the queried IDs (an empty array when none does — the reader never throws on an unmatched region).
- Also accepts a raw `PDEBoundaryCondition[]` instead of a model, so a caller with the recorded rows alone can run the same filter.
- The result preserves record order, so a later, narrower assignment appears after the one it refines.

## Examples

### Basic Examples

```ts
const m = createpde(1);
applyBoundaryCondition(m, 'dirichlet', 'Edge', 1, { u: 0 });
findBoundaryConditions(m, 'Edge', 1).length; // => 1
```

### Scope

```ts
const m = createpde(1);
applyBoundaryCondition(m, 'neumann', 'Edge', 2, { g: 1, q: 0 });
findBoundaryConditions(m, 'Edge', 9).length; // => 0
```

## See Also

[`applyBoundaryCondition`](../a-d/applyBoundaryCondition.md) writes the conditions, and [`findInitialConditions`](findInitialConditions.md) is the sibling reader.
