# gram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
gram(sys: LtiModelInput, type: GramianType): number[][]
```

**See Also:** [`controllabilityGramian`](../a-c/controllabilityGramian.md) · [`covar`](../a-c/covar.md) · [`dlyapchol`](../d/dlyapchol.md) · [`hsvd`](hsvd.md) · [`lyapchol`](../l-m/lyapchol.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Controllability or observability Gramian, or its square-root factor.

## Details

- In continuous time `'c'` solves `A W + W A^T + B B^T = 0` and `'o'` solves `A^T W + W A + C^T C = 0`; the discrete forms replace the first term by `A W A^T - W` and `A^T W A - W`.
- `'cf'` and `'of'` return the upper-triangular factor `R` with `W = R^T R`.
- The model must be stable, and a type outside the four names throws `RangeError`.
- A first-order pole at `-1` with input gain `2` gives `2`, and with unit output gives `0.5`.

## Examples

### Basic Examples

```ts
const g = ss([[-1]], [[2]], [[1]], [[0]]);
gram(g, 'c'); // => [[2]]
gram(g, 'o'); // => [[0.5]]
```

## See Also

[`controllabilityGramian`](../a-c/controllabilityGramian.md), [`observabilityGramian`](../n-o/observabilityGramian.md), [`hsvd`](hsvd.md), [`lyapchol`](../l-m/lyapchol.md).
