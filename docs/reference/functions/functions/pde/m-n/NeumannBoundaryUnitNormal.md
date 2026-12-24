# NeumannBoundaryUnitNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts)

**Surfaces:** functions export

**Usage**

```ts
NeumannBoundaryUnitNormal(coordinates: readonly string[]): PDEBoundaryNormalDescriptor
```

**See Also:** [`MassImpermeableBoundaryValue`](MassImpermeableBoundaryValue.md) · [`SolidBoundaryLoadValue`](../s-w/SolidBoundaryLoadValue.md)
<!-- END GENERATED -->

Descriptor of the outward boundary unit normal `(nx, ny, ...)`.

## Details

- `NeumannBoundaryUnitNormal(coordinates)` builds a frozen `PDEBoundaryNormalDescriptor` for boundary fluxes that depend on the direction, as in `NeumannValue[g n·∇u]` forms written with the normal components.
- `coordinates` is two or three coordinate names; another length or a non-string entry throws.
- [`SolidBoundaryLoadValue`](../s-w/SolidBoundaryLoadValue.md) uses this descriptor internally to assemble the traction per axis.

## Examples

### Basic Examples

```ts
const d = NeumannBoundaryUnitNormal(['x', 'y']);
d.kind; // => 'NeumannBoundaryUnitNormal'
```

## See Also

[`NeumannValue`](NeumannValue.md) and [`SolidBoundaryLoadValue`](../s-w/SolidBoundaryLoadValue.md).
