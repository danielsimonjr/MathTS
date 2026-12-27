# controllabilityGramian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
controllabilityGramian(sys: LtiModelInput): number[][]
```

**See Also:** [`covar`](covar.md) · [`dlyapchol`](../d/dlyapchol.md) · [`gram`](../e-h/gram.md) · [`hsvd`](../e-h/hsvd.md) · [`lyapchol`](../l-m/lyapchol.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Controllability Gramian of a system.

## Details

- For a continuous-time model it solves `A W + W A^T + B B^T = 0`, and for a discrete-time model `A W A^T - W + B B^T = 0`.
- The model must be stable, or the equation has no finite solution.
- A gain of `2` on a first-order pole at `-1` gives the Gramian `[[2]]`.
- [`gram`](../e-h/gram.md) selects the type by argument.

## Examples

### Basic Examples

```ts
controllabilityGramian(ss([[-1]], [[2]], [[1]], [[0]])); // => [[2]]
```

## See Also

[`observabilityGramian`](../n-o/observabilityGramian.md), [`gram`](../e-h/gram.md), [`hsvd`](../e-h/hsvd.md).
