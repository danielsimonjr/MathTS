# ols

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/ols.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/ols.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ols(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, opts?: OlsOptions): OlsResult
```

<!-- END GENERATED -->

Ordinary least-squares regression with per-coefficient inference.

## Details

- `ols(X, response, opts?)` fits the design matrix `X` (rows are observations) against the response vector and returns `OlsResult`: `coefficients` (intercept first), `stderr`, `tValues`, `pValues`, `r2`, `adjR2`, `fStat` and `residuals`.
- `opts.intercept` (default `true`) prepends the constant column; set it `false` for a no-intercept fit. More observations than parameters are required (`n > p`).
- The normal equations `X'X` are computed through the matrix WASM-backed multiply when the dimensions allow, so the fit is exact up to the solver without copying design rows.

## Examples

### Basic Examples

```ts
const r = ols(
  [
    [1, 1],
    [2, 1],
    [3, 0],
    [4, 0],
  ],
  [2, 3, 5, 6]
);
[r.coefficients[0], r.r2]; // => [2, 1]
```

## See Also

[`fitlm`](../f/fitlm.md) is the MATLAB-flavored model class, and [`glm`](../g-k/glm.md) generalizes the error law.
