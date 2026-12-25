# chebinterpolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebinterpolate<Args extends readonly unknown[] = []>(func: (x: number, ...args: Args) => number, deg: number, args?: Args): number[]
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md)
<!-- END GENERATED -->

Chebyshev series that interpolates a function at the Chebyshev points of the first kind, as `numpy.polynomial.chebyshev.chebinterpolate`. NumPy calls the function once with the array of the points; this function calls it once for each point. `Chebyshev.interpolate` interpolates on another interval.

## Details

- `func` — Real function on `[-1, 1]`, called as `func(x, ...args)`.
- `deg` — Degree of the series.
- `args` — More arguments for `func`.
- Returns the `deg + 1` coefficients in ascending degree.

## Examples

### Basic Examples

```ts
chebinterpolate((x) => x * x, 2); // => [0.49999999999999994, 0, 0.4999999999999997]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
