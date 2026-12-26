# Region

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
Region(input: RegionObject | Polyshape): RegionObject
```

**See Also:** [`RegionDimension`](RegionDimension.md) · [`SignedRegionDistance`](../s/SignedRegionDistance.md) · [`isRegionObject`](../i-l/isRegionObject.md) · [`surfaceArea`](../s/surfaceArea.md) · [`volume`](../t-y/volume.md)
<!-- END GENERATED -->

Validates or wraps a geometric region object (Mathematica `Region` parity).

## Details

- An existing `RegionObject` is returned unchanged: `Region` is idempotent.
- A `Polyshape` is wrapped into a 2-D `RegionObject` (`kind = 'PolyshapeRegion'`) with exact area, boundary measure, containment through the polyshape's point-in-rings test, and signed distance to its edges.
- Other inputs throw `TypeError` with `Region: expected a RegionObject or Polyshape`.

## Examples

### Basic Examples

```ts
const r = Region(Disk());
r.measure(); // => 3.141592653589793
```

### Possible Issues

- `Region({})` throws `TypeError`.

## See Also

[`isRegionObject`](../i-l/isRegionObject.md), [`RegionDimension`](RegionDimension.md), and `Polyshape` helpers ([`regionQ`](../r-2/regionQ.md)).
