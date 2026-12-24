# edgeLoad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeLoad(options: PDELoadInput): PDELoadDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeIC`](edgeIC.md) · [`faceBC`](faceBC.md) · [`faceIC`](faceIC.md) · [`faceLoad`](faceLoad.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Edge load, flux or traction descriptor for an `FEModel` (MATLAB `edgeLoad`).

## Details

- `edgeLoad(options)` builds a frozen descriptor with `kind: 'edgeLoad'`; the load fields are `Heat` (flux), `Pressure`, `SurfaceTraction`, `Force`, `Gravity`, `ChargeDensity`, `CurrentSource` and `Value` — a field outside this list is ignored.
- The descriptor carries values only; attach it to region IDs through the model API.

## Examples

### Basic Examples

```ts
const d = edgeLoad({ Force: [10, 0] });
d.kind; // => 'edgeLoad'
d.Force; // => [10, 0]
```

## See Also

[`faceLoad`](faceLoad.md), [`cellLoad`](../a-d/cellLoad.md), and [`vertexLoad`](../s-w/vertexLoad.md).
