# rogersTanimotoDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/sequence-alignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/sequence-alignment.ts)

**Surfaces:** functions export

**Usage**

```ts
rogersTanimotoDissimilarity(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`NeedlemanWunschSimilarity`](../i-p/NeedlemanWunschSimilarity.md) · [`russellRaoDissimilarity`](russellRaoDissimilarity.md)
<!-- END GENERATED -->

Rogers-Tanimoto dissimilarity of two boolean vectors, the Wolfram alias of `rogerstanimoto`.

## Details

- `rogersTanimotoDissimilarity(u, v, w?)` is the same function as [`rogerstanimoto`](../r-y/rogerstanimoto.md): `2 * (c_TF + c_FT) / (c_TT + c_FF + 2 * (c_TF + c_FT))`, and keeps its own page because both names are public exports.

## Examples

### Basic Examples

```ts
rogersTanimotoDissimilarity([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.6666666666666666
```

## See Also

[`rogerstanimoto`](../r-y/rogerstanimoto.md) carries the SciPy name.
