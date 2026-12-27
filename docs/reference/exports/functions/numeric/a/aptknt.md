# aptknt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
aptknt(tau: SplineVectorInput, k: number): number[]
```

**See Also:** [`augknt`](augknt.md) · [`aveknt`](aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Acceptable knot sequence for spline interpolation (Schoenberg-Whitney sites).

## Details

- `aptknt(tau, k)` builds the knot sequence of length `tau.length + k` that guarantees a B-spline of order `k` interpolating the sites `tau`: the interior knots are the knot averages [`aveknt`](aveknt.md) of the sites, and both ends hold `k` repeated end knots.
- The order is clamped to `min(k, tau.length)`, so a short site list lowers the order instead of failing.
- `tau` must be non-decreasing and hold at least 2 values; the order `k` must be a positive integer.
- Use with [`spapi`](../s-2/spapi.md) to interpolate a spline of order `k` at the sites `tau`.

## Examples

### Basic Examples

```ts
aptknt([0, 1, 2, 3, 4], 4); // => [0, 0, 0, 0, 2, 4, 4, 4, 4]
```

The length is one order longer than the site count:

```ts
aptknt([0, 1, 2, 3, 4], 4).length; // => 9
```

### Properties and Relations

The interior knots come from [`aveknt`](aveknt.md), here its single interior average:

```ts
aptknt([0, 1, 2, 3, 4], 4).slice(4, 5); // => [2]
aveknt([0, 1, 2, 3, 4], 4); // => [2]
```

## See Also

[`augknt`](augknt.md) builds the clamped knot sequence of a breakpoint list, [`aveknt`](aveknt.md) computes the knot averages, and [`spapi`](../s-2/spapi.md) interpolates a spline at sites with such knots.
