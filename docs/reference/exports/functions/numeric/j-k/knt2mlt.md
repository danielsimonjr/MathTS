# knt2mlt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
knt2mlt(t: SplineVectorInput): Knt2MltResult
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](knt2brk.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

In-place knot multiplicities (MATLAB `knt2mlt`).

## Details

- `knt2mlt(t)` sorts the knots and returns `{ m, t }` where `m[i]` counts the identical knots immediately before position `i` — zero at each first occurrence, and `t` sorted non-decreasing.

## Examples

### Basic Examples

```ts
knt2mlt([0, 0, 0, 1, 2, 2, 2]); // => { m: [0, 1, 2, 0, 0, 1, 2], t: [0, 0, 0, 1, 2, 2, 2] }
```

## See Also

[`knt2brk`](knt2brk.md) compresses to the distinct breaks instead.
