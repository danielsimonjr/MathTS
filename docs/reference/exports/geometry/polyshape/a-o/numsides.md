# numsides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
numsides(ps: Polyshape, id?: number): number
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Total side (edge) count across all boundaries, or of one boundary.

## Details

- `numsides(ps)` sums boundary vertices over every ring; `numsides(ps, id)` returns the single boundary's count (out-of-range ids throw).
- A closed ring of `n` distinct vertices carries `n` sides.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
numsides(sq); // => 4
```

### Scope

```ts
const hex = nsidedpoly(6);
numsides(hex); // => 6
```

## See Also

[`numboundaries`](numboundaries.md) counts boundaries, not sides; [`boundary`](boundary.md) returns each boundary's vertex cycle.
