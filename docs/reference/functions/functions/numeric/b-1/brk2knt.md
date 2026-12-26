# brk2knt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
brk2knt(breaks: SplineVectorInput, mults: number | SplineVectorInput): number[]
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Knot sequence from a breakpoint list and per-breakpoint multiplicities.

## Details

- `brk2knt(brk, mults)` expands the strictly increasing breakpoints `brk` into the knot sequence where `brk[i]` appears `mults[i]` times, in increasing order.
- `mults` must hold one non-negative integer per breakpoint; a multiplicity of `0` drops that breakpoint.
- The result is the standard knot vector of [`spmak`](../s-3/spmak.md), and the reverse operation reads back with [`knt2brk`](../j-k/knt2brk.md).

## Examples

### Basic Examples

```ts
brk2knt([0, 1, 2], [3, 1, 3]); // => [0, 0, 0, 1, 2, 2, 2]
```

### Properties and Relations

`augknt` with a full-length multiplicity array forwards here:

```ts
augknt([0, 1, 2], 3, [3, 1, 3]); // => [0, 0, 0, 1, 2, 2, 2]
```

## See Also

[`augknt`](../a/augknt.md) builds clamped endpoint knots from a plain breakpoint list, [`knt2brk`](../j-k/knt2brk.md) and [`knt2mlt`](../j-k/knt2mlt.md) extract breakpoints and multiplicities back out.
