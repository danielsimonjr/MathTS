# RegionDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/boolean-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/boolean-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
RegionDifference(r1Input: RegionObject | Polyshape, r2Input: RegionObject | Polyshape): RegionObject
```

**See Also:** [`BooleanRegion`](../a-b/BooleanRegion.md) · [`RegionUnion`](RegionUnion.md) · [`TransformedRegion`](../t-y/TransformedRegion.md)
<!-- END GENERATED -->

Set difference `r1 \ r2` of two regions (Mathematica `RegionDifference` parity).

## Details

- `contains(p)` is `r1.contains(p) && !r2.contains(p)`.
- `signedDistance(p)` is `max(sd1(p), -sd2(p))`; it is `NaN` when either operand's signed distance is `NaN`.
- `measure()` is exact for 2-D polygonal operands (planar polygon subtraction); otherwise a seeded Monte Carlo estimate.
- Operands must share one embedding dimension (`RangeError` otherwise).

## Examples

### Basic Examples

```ts
const d = RegionDifference(Disk([0, 0], 2), Disk([0, 0], 1));
d.contains([1.5, 0]); // => true
d.contains([0.5, 0]); // => false
```

### Scope

```ts
RegionDifference(Disk([0, 0], 2), Disk([0, 0], 1)).contains([0, 2]); // => true
```

## See Also

[`RegionUnion`](RegionUnion.md), [`BooleanRegion`](../a-b/BooleanRegion.md), and [`regionSymmetricDifference`](../r-2/regionSymmetricDifference.md).
