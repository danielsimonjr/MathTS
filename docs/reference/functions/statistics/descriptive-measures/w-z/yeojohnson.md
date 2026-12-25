# yeojohnson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/yeojohnson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/yeojohnson.ts)

**Surfaces:** functions export

**Usage**

```ts
yeojohnson(x: DescriptiveVector, lmbda: number, opts?: YeoJohnsonOptions): number[]
yeojohnson(x: DescriptiveVector, lmbda?: null, opts?: YeoJohnsonOptions): YeoJohnsonResult
```

**See Also:** [`yeojohnson_llf`](yeojohnson_llf.md) · [`yeojohnson_normmax`](yeojohnson_normmax.md) · [`yeojohnson_normplot`](yeojohnson_normplot.md)
<!-- END GENERATED -->

Yeo-Johnson power transformation, the Box-Cox family made valid for negative data.

## Details

- `yeojohnson(x, lmbda)` transforms with the fixed parameter; `yeojohnson(x, null)` estimates the maximum-likelihood `λ` and returns `{ transformed, lmbda }`.
- The formula for `x ≥ 0` with `λ ≠ 0` is `((x + 1)^λ − 1)/λ`; the negative branches mirror it.
- `{ nanPolicy }` is `'propagate'` (default), `'omit'`, or `'raise'`.

## Examples

### Basic Examples

```ts
yeojohnson([1, 2, 3, 4], 0.5); // => [0.8284271247461901, 1.4641016151377544, 2, 2.472135954999579]
```

### Scope

```ts
yeojohnson([-1, 0, 1], null).lmbda; // => 0.9999999603310219
```

## See Also

[`boxcox`](../_-c/boxcox.md) is the positive-data-only sibling.
