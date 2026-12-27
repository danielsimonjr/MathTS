# augknt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
augknt(breaks: SplineVectorInput, k: number, mults: number | SplineVectorInput = 1): number[]
```

**See Also:** [`aptknt`](aptknt.md) · [`aveknt`](aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Augment a breakpoint list into a clamped knot sequence.

## Details

- `augknt(breaks, k)` returns the knot sequence for a spline of order `k` on the strictly increasing breakpoints `breaks`: multiplicity `k` at each end, the given interior multiplicity at each interior breakpoint (default `1`).
- `mults` may be one non-negative integer, an array of `breaks.length - 2` interior multiplicities, or a full-length multiplicity array of `breaks.length`, which is passed to [`brk2knt`](../b-1/brk2knt.md) as-is.
- The result has `breaks.length - 2 + (k - 1) + 1 + ...` and is the standard input of [`spmak`](../s-3/spmak.md).
- `breaks` needs at least 2 values; `k` must be a positive integer.

## Examples

### Basic Examples

```ts
augknt([0, 1, 2], 4); // => [0, 0, 0, 0, 1, 2, 2, 2, 2]
```

An interior multiplicity lowers the smoothness across that breakpoint:

```ts
augknt([0, 1, 2], 4, 2); // => [0, 0, 0, 0, 1, 1, 2, 2, 2, 2]
```

### Properties and Relations

A full-length multiplicity array is forwarded to [`brk2knt`](../b-1/brk2knt.md):

```ts
augknt([0, 1, 2], 4, [4, 1, 4]); // => [0, 0, 0, 0, 1, 2, 2, 2, 2]
```

## See Also

[`brk2knt`](../b-1/brk2knt.md) expands a breakpoint/multiplicity pair directly, [`aptknt`](aptknt.md) builds interpolation knots instead, and [`aveknt`](aveknt.md) reads knot averages back.
