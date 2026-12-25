# ndtriExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
ndtriExp(x: number): number
ndtriExp(x: readonly number[]): number[]
ndtriExp(x: Float64Array): Float64Array
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

The normal quantile of the log-CDF: solves `ln Phi(x) = y` for the root `x <= 0`.

## Details

- Valid for `y <= ln(1/2)`; there the root is non-positive and well conditioned, so deep tails keep all digits (a Newton refinement on the carefully computed `ln Phi`). The name is the SciPy `ndtri_exp`.
- Near `y = ln(1/2)` the answer approaches `0` from below.

## Examples

```ts
ndtriExp(-1); // => -0.33747496376420255
ndtriExp(-0.6931471805599453); // => 2.9064941568900345e-17
```
