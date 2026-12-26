# RegionUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/boolean-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/boolean-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
RegionUnion(...args: (RegionObject | Polyshape | readonly (RegionObject | Polyshape)[])[]): RegionObject
```

**See Also:** [`BooleanRegion`](../a-b/BooleanRegion.md) · [`RegionDifference`](RegionDifference.md) · [`TransformedRegion`](../t-y/TransformedRegion.md)
<!-- END GENERATED -->

Union of two or more regions (Mathematica `RegionUnion` parity).

## Details

- `contains(p)` is true when any operand contains `p`.
- `measure()` is the exact sum of the operand measures when every pair of operand bounding boxes is disjoint; otherwise it is a seeded Monte Carlo estimate over the combined bounding box.
- `signedDistance` is the minimum distance to the operands, signed by union membership. `boundaryMeasure()` is the exact sum of operand boundary measures when boxes are disjoint, and `NaN` otherwise.
- Operands must share one embedding dimension; a `Polyshape` operand is wrapped by `Region` first.
- Accepts arguments spread or a single array of regions.

## Examples

### Basic Examples

```ts
const u = RegionUnion([Disk([0, 0], 1), Disk([3, 0], 1)]);
u.measure(); // => 6.283185307179586
u.contains([3, 0]); // => true
```

### Scope

```ts
const u = RegionUnion([Disk([0, 0], 1), Disk([0.5, 0], 1)]);
u.contains([0.7, 0]); // => true
u.contains([0.2, 0]); // => true
```

### Possible Issues

- With overlapping operands the measure is a Monte Carlo estimate; prefer disjoint operands or a polygonal `Polyshape` union for exact values.

## See Also

[`RegionDifference`](RegionDifference.md), [`BooleanRegion`](../a-b/BooleanRegion.md), and [`regionDisjoint`](regionDisjoint.md).
