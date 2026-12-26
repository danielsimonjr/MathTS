# optknt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
optknt(tau: SplineVectorInput, k: number, maxiter = 20): number[]
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md)
<!-- END GENERATED -->

Good interpolation knots for a spline space (MATLAB `optknt`).

## Details

- `optknt(tau, k, maxiter?)` returns the knot sequence that makes order-`k` interpolation at the sites `tau` optimal in the Lebesgue sense, iterating toward the Chebyshev-Demko points; the result has length `tau.length + k`.

## Examples

### Basic Examples

```ts
optknt([0, 1, 2, 3, 4], 4); // => [0, 0, 0, 0, 2, 4, 4, 4, 4]
```

## See Also

[`spapi`](../s-2/spapi.md) consumes the knots, and [`chbpnt`](../c-1/chbpnt.md) computes the related Chebyshev-Demko sites.
