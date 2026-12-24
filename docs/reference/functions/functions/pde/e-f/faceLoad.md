# faceLoad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
faceLoad(options: PDELoadInput): PDELoadDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeIC`](edgeIC.md) · [`edgeLoad`](edgeLoad.md) · [`faceBC`](faceBC.md) · [`faceIC`](faceIC.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Face load, flux or traction descriptor for an `FEModel` (MATLAB `faceLoad`).

## Details

- `faceLoad(options)` builds a frozen descriptor with `kind: 'faceLoad'`; the load fields are `Heat`, `Pressure`, `SurfaceTraction`, `Force`, `Gravity`, `ChargeDensity`, `CurrentSource` and `Value`.

## Examples

### Basic Examples

```ts
const d = faceLoad({ SurfaceTraction: [1, 0] });
d.kind; // => 'faceLoad'
d.SurfaceTraction; // => [1, 0]
```

## See Also

[`edgeLoad`](edgeLoad.md), [`cellLoad`](../a-d/cellLoad.md), and [`vertexLoad`](../s-w/vertexLoad.md).
