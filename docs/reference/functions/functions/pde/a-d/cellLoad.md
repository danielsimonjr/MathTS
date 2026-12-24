# cellLoad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
cellLoad(options: PDELoadInput): PDELoadDescriptor
```

**See Also:** [`cellIC`](cellIC.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md) · [`farFieldBC`](../e-f/farFieldBC.md)
<!-- END GENERATED -->

Cell load or source descriptor for an `FEModel` (MATLAB `cellLoad`).

## Details

- `cellLoad(options)` builds a frozen descriptor with `kind: 'cellLoad'`; the load fields are `Heat` (volumetric source), `Pressure`, `SurfaceTraction`, `Force`, `Gravity`, `ChargeDensity`, `CurrentSource` and `Value`.

## Examples

### Basic Examples

```ts
const d = cellLoad({ Heat: 10 });
d.kind; // => 'cellLoad'
d.Heat; // => 10
```

## See Also

[`edgeLoad`](../e-f/edgeLoad.md), [`faceLoad`](../e-f/faceLoad.md), and [`vertexLoad`](../s-w/vertexLoad.md).
