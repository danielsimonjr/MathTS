# regionConvert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-convert.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-convert.ts)

**Surfaces:** functions export

**Usage**

```ts
regionConvert(region: RegionInput, form: 'Implicit'): ImplicitFormRegion
regionConvert(region: RegionInput, form: 'Parametric'): ParametricFormRegion
regionConvert(region: RegionInput, form: 'Mesh' | 'BoundaryMesh'): DiscreteMeshRegionObject
```

**See Also:** [`regionResize`](../r-2/regionResize.md) · [`regionSymmetricDifference`](../r-2/regionSymmetricDifference.md)
<!-- END GENERATED -->

Representation change for a region (Mathematica `RegionConvert` parity).

## Details

- `regionConvert(region, form)` accepts the form `'Implicit'` and returns a region specification that answers membership through the predicate form.
- Meshes convert through their cells; curved kinds keep an answerable `contains`.
- Both region families are accepted.

## Examples

### Basic Examples

```ts
regionConvert(rectangle([0, 0], [1, 1]), 'Implicit').kind; // => "derived"
```

## See Also

[`parametricRegion`](../o-p/parametricRegion.md), [`canonicalizeRegion`](../c/canonicalizeRegion.md), and [`regionResize`](../r-2/regionResize.md).
