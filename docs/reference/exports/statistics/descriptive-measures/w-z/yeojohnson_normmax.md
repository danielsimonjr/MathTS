# yeojohnson_normmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/yeojohnson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/yeojohnson.ts)

**Surfaces:** functions export

**Usage**

```ts
yeojohnson_normmax(x: DescriptiveVector, brack?: YeoJohnsonBracket | null, opts?: YeoJohnsonOptions): number
```

**See Also:** [`yeojohnson`](yeojohnson.md) · [`yeojohnson_llf`](yeojohnson_llf.md) · [`yeojohnson_normplot`](yeojohnson_normplot.md)
<!-- END GENERATED -->

The maximum-likelihood Yeo-Johnson lambda of a sample (`scipy.stats.yeojohnson_normmax` parity).

## Details

- Bounded/bracketed Brent optimization over the log-likelihood; the bracket `[a, b]` (or `[a, b, c]`) defaults to the SciPy standard.
- `{ nanPolicy }` follows the SciPy policies.

## Examples

### Basic Examples

```ts
yeojohnson_normmax([1, 2, 3, 4, 5]); // => 0.6998074260081139
```

## See Also

[`yeojohnson`](yeojohnson.md) applies the found lambda.
