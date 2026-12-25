# chebline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebline(off: number, scl: number): number[]
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md)
<!-- END GENERATED -->

Chebyshev series of the straight line `off + scl * x`, as `numpy.polynomial.chebyshev.chebline`.

## Details

- `off` — Value at `x = 0`.
- `scl` — Slope.
- Returns the coefficients of the line; `[off]` for a zero slope.

## Examples

### Basic Examples

```ts
chebline(3, 2); // => [3, 2]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
