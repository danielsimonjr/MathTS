# faceIC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
faceIC(options: PDEICInput | number | number[]): PDEICDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeIC`](edgeIC.md) · [`edgeLoad`](edgeLoad.md) · [`faceBC`](faceBC.md) · [`faceLoad`](faceLoad.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Face initial condition descriptor for an `FEModel` (MATLAB `faceIC`).

## Details

- `faceIC(options)` builds a frozen descriptor with `kind: 'faceIC'`; a plain number or number array is read as the value (`Value`), and an object form carries `Temperature` or a function of the location.

## Examples

### Basic Examples

```ts
const d = faceIC(2);
d.kind; // => 'faceIC'
d.Value; // => 2
```

## See Also

[`edgeIC`](edgeIC.md), [`cellIC`](../a-d/cellIC.md), and [`vertexIC`](../s-w/vertexIC.md).
