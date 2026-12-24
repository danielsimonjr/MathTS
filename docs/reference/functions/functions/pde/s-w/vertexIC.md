# vertexIC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexIC(options: PDEICInput | number | number[]): PDEICDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md)
<!-- END GENERATED -->

Vertex initial condition descriptor for an `FEModel` (MATLAB `vertexIC`).

## Details

- `vertexIC(options)` builds a frozen descriptor with `kind: 'vertexIC'`; an object form carries `Temperature` or `Velocity` (the initial `ut0` for the waveform term), and a plain number or array is read as the value (`Value`).

## Examples

### Basic Examples

```ts
const d = vertexIC({ Velocity: [1, 2] });
d.kind; // => 'vertexIC'
d.Velocity; // => [1, 2]
```

## See Also

[`edgeIC`](../e-f/edgeIC.md), [`faceIC`](../e-f/faceIC.md), and [`cellIC`](../a-d/cellIC.md).
