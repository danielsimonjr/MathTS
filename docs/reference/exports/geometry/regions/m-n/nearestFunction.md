# nearestFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/point-constructions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/point-constructions.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestFunction<T>(points: readonly (readonly number[])[], opts: NearestFunctionOptions<T> & { values: readonly T[]; }): NearestQuery<T>
nearestFunction(points: readonly (readonly number[])[], opts?: NearestFunctionOptions<number[]>): NearestQuery<number[]>
```

**See Also:** [`midpoint`](midpoint.md) · [`negativelyOrientedPoints`](negativelyOrientedPoints.md) · [`perpendicularBisector`](../o-p/perpendicularBisector.md) · [`positivelyOrientedPoints`](../o-p/positivelyOrientedPoints.md)
<!-- END GENERATED -->

Reusable nearest-point query over a fixed point set (Mathematica `NearestFunction` parity).

## Details

- `nearestFunction(points, opts)` returns a query callable as `query(x)` (all nearest at the smallest distance, as a list), `query(x, n)` (n nearest), or `query(x, radius)` (nearest within a radius).
- `opts.values` returns payload values in place of the points; `opts.distance` picks the Minkowski order `p >= 1` (`Infinity` = chessboard) or a custom distance callback.
- Ties break in data order; the query is backed by the k-d tree.

## Examples

### Basic Examples

```ts
const q = nearestFunction(
  [
    [0, 0],
    [3, 0],
  ],
  { values: ['a', 'b'] }
);
q([0.5, 0]); // => ["a"]
```

### Scope

```ts
const q = nearestFunction(
  [
    [0, 0],
    [3, 0],
  ],
  { values: ['a', 'b'] }
);
q([4, 0]); // => ["b"]
```

## See Also

[`regionNearestFunction`](../r-2/regionNearestFunction.md), [`nearestMeshCells`](nearestMeshCells.md), and [`midpoint`](midpoint.md).
