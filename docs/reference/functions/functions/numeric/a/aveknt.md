# aveknt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
aveknt(t: SplineVectorInput, k: number): number[]
```

**See Also:** [`aptknt`](aptknt.md) · [`augknt`](augknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Knot averages (Greville abscissae) of a knot sequence.

## Details

- `aveknt(t, k)` returns the `t.length - k` averages the order-`k` knot sequence `t` implies: `avg[i] = (t[i + 1] + ... + t[i + k - 1]) / (k - 1)`, or the midpoints `(t[i] + t[i + 1]) / 2` when `k === 1`.
- The knots `t` must be non-decreasing and hold at least `k + 1` values; `k` must be a positive integer.
- The averages are the control-point abscissae of a B-spline (`Greville` abscissae) and the interior knots that [`aptknt`](aptknt.md) generates for the same order.

## Examples

### Basic Examples

```ts
aveknt([0, 0, 0, 0, 1, 2, 2, 2, 2], 4); // => [0, 0.3333333333333333, 1, 1.6666666666666665, 2]
```

Order 1 averages midpoints:

```ts
aveknt([0, 1, 2, 3], 1); // => [0.5, 1.5, 2.5]
```

## See Also

[`aptknt`](aptknt.md) uses the averages as interpolation knots, and [`augknt`](augknt.md) builds the clamped knot sequence the averages round-trip from.
