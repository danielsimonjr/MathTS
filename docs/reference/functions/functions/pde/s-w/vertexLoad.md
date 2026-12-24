# vertexLoad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexLoad(options: PDELoadInput): PDELoadDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md)
<!-- END GENERATED -->

Vertex load descriptor for an `FEModel` (MATLAB `vertexLoad`).

## Details

- `vertexLoad(options)` builds a frozen descriptor with `kind: 'vertexLoad'`; the load fields are `Heat`, `Pressure`, `SurfaceTraction`, `Force`, `Gravity`, `ChargeDensity`, `CurrentSource` and `Value`.
- On a `PDEModel` the assembly reads vertex loads from `model.PointLoads` as `[vertexID, equationIndex(1-based), value]`.

## Examples

### Basic Examples

```ts
const d = vertexLoad({ Force: [0, 5] });
d.kind; // => 'vertexLoad'
d.Force; // => [0, 5]
```

## See Also

[`edgeLoad`](../e-f/edgeLoad.md), [`faceLoad`](../e-f/faceLoad.md), and [`cellLoad`](../a-d/cellLoad.md).
