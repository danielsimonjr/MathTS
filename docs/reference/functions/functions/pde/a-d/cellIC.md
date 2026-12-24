# cellIC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
cellIC(options: PDEICInput | number | number[]): PDEICDescriptor
```

**See Also:** [`cellLoad`](cellLoad.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md) · [`farFieldBC`](../e-f/farFieldBC.md)
<!-- END GENERATED -->

Cell initial condition descriptor for an `FEModel` (MATLAB `cellIC`).

## Details

- `cellIC(options)` builds a frozen descriptor with `kind: 'cellIC'`; a plain number or number array is read as the value (`Value`), and an object form carries `Temperature` or a function of the location.

## Examples

### Basic Examples

```ts
const d = cellIC(0);
d.kind; // => 'cellIC'
d.Value; // => 0
```

## See Also

[`edgeIC`](../e-f/edgeIC.md), [`faceIC`](../e-f/faceIC.md), and [`vertexIC`](../s-w/vertexIC.md).
