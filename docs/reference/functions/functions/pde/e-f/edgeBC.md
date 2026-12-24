# edgeBC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeBC(options: PDEBCInput): PDEBCDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeIC`](edgeIC.md) · [`edgeLoad`](edgeLoad.md) · [`faceBC`](faceBC.md) · [`faceIC`](faceIC.md) · [`faceLoad`](faceLoad.md) · [`farFieldBC`](farFieldBC.md)
<!-- END GENERATED -->

Edge boundary condition descriptor for an `FEModel` (MATLAB `edgeBC`).

## Details

- `edgeBC(options)` validates the condition fields (`u`, `h`, `g`, `q`, `Constraint`, `XDisplacement`/`YDisplacement`/`ZDisplacement`, `ElectricPotential`, `Temperature`, `HeatFlux`, `Emissivity`) and returns a frozen descriptor with `kind: 'edgeBC'`; a scalar `u` is stored as `Value`.
- The descriptor only carries the values — attach it to a 2-D model region through the model API; the regions come from the model, not from the descriptor.
- The sibling descriptors [`faceBC`](faceBC.md) (3-D faces) and [`vertexBC`](../s-w/vertexBC.md) validate the same fields.

## Examples

### Basic Examples

```ts
const d = edgeBC({ u: 0 });
d.kind; // => 'edgeBC'
d.Value; // => 0
```

## See Also

[`faceBC`](faceBC.md) and [`vertexBC`](../s-w/vertexBC.md), and [`farFieldBC`](farFieldBC.md) for exterior problems.
