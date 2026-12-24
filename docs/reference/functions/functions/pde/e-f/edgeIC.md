# edgeIC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeIC(options: PDEICInput | number | number[]): PDEICDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeLoad`](edgeLoad.md) · [`faceBC`](faceBC.md) · [`faceIC`](faceIC.md) · [`faceLoad`](faceLoad.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Edge initial condition descriptor for an `FEModel` (MATLAB `edgeIC`).

## Details

- `edgeIC(options)` builds a frozen descriptor with `kind: 'edgeIC'`; a plain number or number array is read as the value (`Value`), and an object form carries `Temperature` or a function of the location.
- The sibling descriptors [`faceIC`](faceIC.md), [`cellIC`](../a-d/cellIC.md) and [`vertexIC`](../s-w/vertexIC.md) validate the same inputs for their region type.

## Examples

### Basic Examples

```ts
const d = edgeIC(1);
d.kind; // => 'edgeIC'
d.Value; // => 1
```

## See Also

[`faceIC`](faceIC.md), [`cellIC`](../a-d/cellIC.md), and [`vertexIC`](../s-w/vertexIC.md).
