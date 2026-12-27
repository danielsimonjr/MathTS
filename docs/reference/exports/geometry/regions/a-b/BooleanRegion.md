# BooleanRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/boolean-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/boolean-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
BooleanRegion(predicate: (...memberships: boolean[]) => boolean, regionsInput: readonly (RegionObject | Polyshape)[]): RegionObject
```

**See Also:** [`RegionDifference`](../r-1/RegionDifference.md) · [`RegionUnion`](../r-1/RegionUnion.md) · [`TransformedRegion`](../t-y/TransformedRegion.md)
<!-- END GENERATED -->

General boolean combination through a predicate on operand membership (Mathematica `BooleanRegion` parity).

## Details

- The predicate receives the `contains` verdicts of the children in order: `(inRegion1, inRegion2, ...) => boolean`.
- `measure()`, `boundaryMeasure()` and `signedDistance()` follow the boolean combinator's structure — exact for polygonal operands in exact branches, seeded Monte Carlo otherwise.
- Children must share one embedding dimension.

## Examples

### Basic Examples

```ts
const b = BooleanRegion((a, c) => a && c, [Disk([0, 0], 1), Disk([0.5, 0], 1)]);
b.contains([0.2, 0]); // => true
b.contains([-0.8, 0]); // => false
```

## See Also

[`RegionUnion`](../r-1/RegionUnion.md), [`RegionDifference`](../r-1/RegionDifference.md), and [`csgRegion`](../c/csgRegion.md).
