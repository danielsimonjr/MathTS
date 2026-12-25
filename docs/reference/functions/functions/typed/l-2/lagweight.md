# lagweight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagweight(x: number): number
lagweight(x: readonly number[] | Float64Array): number[]
lagweight(x: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`lag2poly`](../l-1/lag2poly.md) · [`lagadd`](../l-1/lagadd.md) · [`lagcompanion`](../l-1/lagcompanion.md) · [`lagder`](../l-1/lagder.md) · [`lagdiv`](../l-1/lagdiv.md) · [`lagfit`](../l-1/lagfit.md) · [`lagfromroots`](../l-1/lagfromroots.md) · [`laggrid2d`](../l-1/laggrid2d.md)
<!-- END GENERATED -->

Weight function `exp(-x)` for which the Laguerre polynomials are orthogonal, as `numpy.polynomial.laguerre.lagweight`.

## Details

- `x` — Real point, (nested) array or Matrix of points.
- Returns the weights, with the shape of `x`.

## Examples

### Basic Examples

```ts
lagweight(0); // => 1
```

## See Also

[[`lagadd`](../l-1/lagadd.md)](../l-1/lagadd.md), [[`lagsub`](../l-1/lagsub.md)](../l-1/lagsub.md), [[`lagmulx`](../l-1/lagmulx.md)](../l-1/lagmulx.md), [[`lagmul`](../l-1/lagmul.md)](../l-1/lagmul.md) of the same series family.
