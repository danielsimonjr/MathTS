# filledTorus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
filledTorus(center?: readonly number[], radii?: number | readonly [number, number]): FilledTorusRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

3-D solid torus (Mathematica `FilledTorus` parity).

## Details

- Major radius `R = (rInner + rOuter) / 2`, minor tube radius `r = (rOuter - rInner) / 2`; defaults `[0.5, 1]` at `[0, 0, 0]` give volume `2 * pi^2 * R * r^2`.
- A scalar `radii` value `r` is read as `[r / 2, r]`, matching `annulus`.
- `contains` tests the radial-tube distance exactly; the tube axis lies in the `[cx, cy]` plane at height `cz`.

## Examples

### Basic Examples

```ts
filledTorus().measure(); // => 0.9252754126021273
```

### Scope

```ts
filledTorus().contains([0.75, 0, 0]); // => true
```

## See Also

[`torus`](../t-y/torus.md), [`annulus`](../a-b/annulus.md), and [`cylinder`](../c/cylinder.md).
