# observabilityGramian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
observabilityGramian(sys: LtiModelInput): number[][]
```

**See Also:** [`controllabilityGramian`](../a-c/controllabilityGramian.md) · [`covar`](../a-c/covar.md) · [`dlyapchol`](../d/dlyapchol.md) · [`gram`](../e-h/gram.md) · [`hsvd`](../e-h/hsvd.md) · [`lyapchol`](../l-m/lyapchol.md)
<!-- END GENERATED -->

Observability Gramian of a system.

## Details

- For a continuous-time model it solves `A^T W + W A + C^T C = 0`, and for a discrete-time model `A^T W A - W + C^T C = 0`.
- The model must be stable.
- A unit output on a first-order pole at `-1` gives the Gramian `[[0.5]]`.
- [`gram`](../e-h/gram.md) selects the type by argument.

## Examples

### Basic Examples

```ts
observabilityGramian(ss([[-1]], [[2]], [[1]], [[0]])); // => [[0.5]]
```

## See Also

[`controllabilityGramian`](../a-c/controllabilityGramian.md), [`gram`](../e-h/gram.md), [`balreal`](../a-c/balreal.md).
