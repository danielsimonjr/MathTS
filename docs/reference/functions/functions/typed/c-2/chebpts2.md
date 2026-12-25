# chebpts2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebpts2(npts: number): number[]
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Chebyshev points of the second kind: `npts` points `cos(pi * k / (npts - 1))` in ascending order, with both ends of `[-1, 1]`, as `numpy.polynomial.chebyshev.chebpts2`.

## Details

- `npts` — Number of points, 2 or more.
- Returns the points in ascending order; the middle point of an odd count is exactly 0.

## Examples

### Basic Examples

```ts
chebpts2(3); // => [-1, 0, 1]
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
