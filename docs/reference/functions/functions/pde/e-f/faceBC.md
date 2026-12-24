# faceBC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
faceBC(options: PDEBCInput): PDEBCDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeIC`](edgeIC.md) · [`edgeLoad`](edgeLoad.md) · [`faceIC`](faceIC.md) · [`faceLoad`](faceLoad.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Face boundary condition descriptor for an `FEModel` (MATLAB `faceBC`).

## Details

- `faceBC(options)` validates the condition fields and returns a frozen descriptor with `kind: 'faceBC'`; a scalar `u` is stored as `Value`, and `g`/`q` (Neumann/Robin), `Temperature`, `HeatFlux`, `Constraint`, displacement and `ElectricPotential` fields are validated the same way.
- The descriptor carries values only — attach it to a 3-D model region through the model API.

## Examples

### Basic Examples

```ts
const d = faceBC({ Face: 2, u: 5 });
d.kind; // => 'faceBC'
d.Value; // => 5
```

## See Also

[`edgeBC`](edgeBC.md) for 2-D edges, and [`vertexBC`](../s-w/vertexBC.md).
