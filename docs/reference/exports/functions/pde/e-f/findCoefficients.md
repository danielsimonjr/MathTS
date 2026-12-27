# findCoefficients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/model-views.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/model-views.ts)

**Surfaces:** functions export

**Usage**

```ts
findCoefficients(modelOrList: PDEModelView | readonly PDECoefficientAssignment[], regionType?: 'Face' | 'Cell' | 'face' | 'cell', regionID?: number | number[]): PDECoefficientAssignment | undefined
```

**See Also:** [`findBoundaryConditions`](findBoundaryConditions.md) · [`findInitialConditions`](findInitialConditions.md)
<!-- END GENERATED -->

Reads back the last matching coefficient assignment of a region.

## Details

- `findCoefficients(model, regionType?, regionID?)` walks `model.EquationCoefficients` and returns the last assignment whose region covers the query, or `undefined` when no assignment matches.
- Without a `regionType` the query matches assignments scoped to `All`; on a model with no assignments the result is `undefined`.
- Also accepts a raw assignment list instead of a model, so callers with the recorded rows alone can run the same last-match lookup.

## Examples

### Basic Examples

```ts
const m = createpde(1);
specifyCoefficients(m, { Face: 1, m: 0, d: 1, c: 1, a: 0, f: 2 });
const r = findCoefficients(m, 'Face', 1);
[r.c, r.f]; // => [1, 2]
```

## See Also

[`specifyCoefficients`](../s-w/specifyCoefficients.md) writes the assignments, and [`findBoundaryConditions`](findBoundaryConditions.md) and [`findInitialConditions`](findInitialConditions.md) are the sibling readers.
