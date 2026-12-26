# chbpnt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
chbpnt(t: SplineVectorInput, k: number, tol = 1e-10): number[]
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Chebyshev-Demko points of a spline space (MATLAB `chbpnt`).

## Details

- `chbpnt(t, k)` computes for the spline space `S(k, t)` (order `k`, knots `t`) the `n = t.length - k` sites where the Chebyshev spline of that space equioscillates, by a Remez exchange started from the [`aveknt`](../a/aveknt.md) abscissae.
- The sites are the good interpolation sites for the space; with them, [`spapi`](../s-2/spapi.md) reproduces polynomials of degree up to `n - 1` without oscillation.
- `t` must be a clamped non-decreasing knot sequence; `tol` (default `1e-10`) stops the alternation loop.

## Examples

### Basic Examples

For a cubic space with a single interior knot at `0.5`, one alternation site:

```ts
chbpnt([0, 0, 0.5, 1, 1], 4); // => [0.5]
```

Three interior knots give three sites:

```ts
chbpnt([0, 0, 0.25, 0.5, 0.75, 1, 1], 4); // => [0.25, 0.7499999999911171, 0.75]
```

## See Also

[`optknt`](../o/optknt.md) gives the alternative good-interpolation sites, and [`spapi`](../s-2/spapi.md) consumes either set.
