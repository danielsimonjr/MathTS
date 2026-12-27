# companion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
companion(coeffs: Vec): number[][]
companion(coeffs: VectorMatrix): OutputMatrix
```

**See Also:** [`circulant`](circulant.md) · [`generalizedEig`](../g-h/generalizedEig.md) · [`logdet`](../l-1/logdet.md) · [`qz`](../q/qz.md) · [`vander`](../t-w/vander.md)
<!-- END GENERATED -->

Companion matrix of a monic-normalized polynomial.

## Details

- `companion(coeffs)` builds the n-by-n companion matrix of the polynomial `a0 x^n + a1 x^(n-1) + ... + an` with `coeffs` in highest-degree-first order (NumPy companion convention), where `n = coeffs.length - 1`.
- The first row is `-a[1..n] / a[0]` and the subdiagonal is all ones; the eigenvalues of the matrix are the polynomial's roots.
- At least 2 coefficients are needed and the leading coefficient must be nonzero, or the call throws.

## Examples

### Basic Examples

The companion matrix of `x^2 - 2`:

```ts
companion([1, 0, -2]); // => [[0, 2], [1, 0]]
```

### Properties and Relations

The trace of the companion matrix is `-a[1] / a[0]`, the coefficient sum of the roots:

```ts
companion([1, 0, -2]).reduce((s, row, i) => s + row[i], 0); // => 0
```

## See Also

[`rootsLegendre`](../r-1/rootsLegendre.md) and the orthogonal-polynomial family return roots directly, and [`eig`](../../../matrix/operations/e/eig.md) of the matrix package computes this matrix's eigenvalues.
