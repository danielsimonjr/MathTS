# russellRaoDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/sequence-alignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/sequence-alignment.ts)

**Surfaces:** functions export

**Usage**

```ts
russellRaoDissimilarity(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`NeedlemanWunschSimilarity`](../i-p/NeedlemanWunschSimilarity.md) · [`rogersTanimotoDissimilarity`](rogersTanimotoDissimilarity.md)
<!-- END GENERATED -->

Russell-Rao dissimilarity of two boolean vectors, the Wolfram alias of `russellrao`.

## Details

- `russellRaoDissimilarity(u, v, w?)` is the same function as [`russellrao`](../r-y/russellrao.md): `(n - c_TT) / n`, and keeps its own page because both names are public exports.

## Examples

### Basic Examples

```ts
russellRaoDissimilarity([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.5
```

## See Also

[`russellrao`](../r-y/russellrao.md) carries the SciPy name.
