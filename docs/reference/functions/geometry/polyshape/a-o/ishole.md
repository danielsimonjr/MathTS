# ishole

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
ishole(ps: Polyshape): boolean[]
ishole(ps: Polyshape, id: number): boolean
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Per-boundary hole flags of a polyshape.

## Details

- `ishole(ps)` returns a boolean per boundary; `ishole(ps, id)` answers one boundary (out-of-range ids throw).
- Ring orientation sets the flag: a hole boundary has negative signed area.

## Examples

### Basic Examples

```ts
const withHole = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [NaN, NaN],
  [1, 1],
  [3, 1],
  [3, 2],
  [1, 2],
]);
ishole(withHole); // => [false, true]
```

### Scope

```ts
const withHole = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [NaN, NaN],
  [1, 1],
  [3, 1],
  [3, 2],
  [1, 2],
]);
ishole(withHole, 1); // => true
```

## See Also

[`holes`](holes.md) returns the hole regions; [`signedRingArea`](../p-t/signedRingArea.md) is the orientation the flag reads.
