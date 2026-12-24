# vertexBC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexBC(options: PDEBCInput): PDEBCDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md)
<!-- END GENERATED -->

Vertex boundary condition descriptor for an `FEModel` (MATLAB `vertexBC`).

## Details

- `vertexBC(options)` validates condition fields such as `Constraint` (`'fixed'`), displacement components and `Temperature`, and returns a frozen descriptor with `kind: 'vertexBC'`.
- The descriptor carries values only — attach it to vertex IDs through the model API.

## Examples

### Basic Examples

```ts
const d = vertexBC({ Constraint: 'fixed' });
d.kind; // => 'vertexBC'
d.Constraint; // => 'fixed'
```

## See Also

[`edgeBC`](../e-f/edgeBC.md) and [`faceBC`](../e-f/faceBC.md), and [`vertexLoad`](vertexLoad.md) for the load counterpart.
