# pdearcl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
pdearcl(p: readonly number[], xy: ReadonlyArray<readonly number[]>, s: readonly number[], s0: number, s1: number): number[]
```

**See Also:** [`pdecirc`](pdecirc.md) · [`pdeellip`](pdeellip.md) · [`pdepoly`](pdepoly.md) · [`pderect`](pderect.md)
<!-- END GENERATED -->

Parameter values of points on a curve by arc length (MATLAB `pdearcl`).

## Details

- `pdearcl(p, xy, s, s0, s1)` treats `xy` as the polyline of a curve (one row of `x`, one row of `y`) whose parameter values are the increasing array `p`, and interpolates the parameter for each arc length in `s`; the scale is normalized through `s0` (start) and `s1` (end).
- A `s` value outside `[s0, s1]` throws `RangeError`; `p` must strictly increase, `xy` needs one column per `p` entry, and the curve is traversed point by point.

## Examples

### Basic Examples

```ts
const p = pdearcl(
  [0, 1],
  [
    [0, 1],
    [0, 0],
  ],
  [0, 0.5, 1],
  0,
  1
);
p.join(','); // => '0,0.5,1'
```

## See Also

[`pdecirc`](pdecirc.md) and [`decsg`](../a-d/decsg.md).
