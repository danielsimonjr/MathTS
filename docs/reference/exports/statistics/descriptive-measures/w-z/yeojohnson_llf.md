# yeojohnson_llf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/yeojohnson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/yeojohnson.ts)

**Surfaces:** functions export

**Usage**

```ts
yeojohnson_llf(lmb: number, data: DescriptiveVector, opts?: YeoJohnsonOptions): number
```

**See Also:** [`yeojohnson`](yeojohnson.md) · [`yeojohnson_normmax`](yeojohnson_normmax.md) · [`yeojohnson_normplot`](yeojohnson_normplot.md)
<!-- END GENERATED -->

Yeo-Johnson log-likelihood of a sample at parameter `lmbda` (`scipy.stats.yeojohnson_llf` parity).

## Details

- Larger values indicate a better normalizing fit.
- `{ nanPolicy }` follows the SciPy policies.

## Examples

### Basic Examples

```ts
yeojohnson_llf(1, [-1, 0, 1]); // => 0.6081976621622467
```

## See Also

[`yeojohnson_normmax`](yeojohnson_normmax.md) maximizes it.
