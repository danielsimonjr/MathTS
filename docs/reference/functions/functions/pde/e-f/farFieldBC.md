# farFieldBC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
farFieldBC(options?: PDEFarFieldBCInput): PDEBCDescriptor
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](edgeBC.md) · [`edgeIC`](edgeIC.md) · [`edgeLoad`](edgeLoad.md) · [`faceBC`](faceBC.md) · [`faceIC`](faceIC.md) · [`faceLoad`](faceLoad.md)
<!-- END GENERATED -->

Far-field (absorbing) boundary condition descriptor for exterior problems.

## Details

- `farFieldBC(options?)` builds a frozen descriptor with `kind: 'farFieldBC'` for the asymptotic condition `∂u/∂n + (α / r) u = 0` on the outer boundary of an exterior acoustic, electromagnetic or electrostatic domain.
- `options.WaveNumber` is the exterior wave number `k`; `options.DecayRate` is `α` (default `1` in 3-D, `0.5` in 2-D); `options.Origin` is the reference point `[x0, y0, z0?]` for the radial distance `r` (default `[0, 0, 0]`).
- Omitted options keep only the defaults: `{ kind: 'farFieldBC', DecayRate: 1 }` with no wave number.

## Examples

### Basic Examples

```ts
const d = farFieldBC({ WaveNumber: 2 });
d.kind; // => 'farFieldBC'
d.DecayRate; // => 1
```

## See Also

[`edgeBC`](edgeBC.md), [`faceBC`](faceBC.md), and the acoustic [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md).
