# hsvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/gramians.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/gramians.ts)

**Surfaces:** functions export

**Usage**

```ts
hsvd(sys: LtiModelInput): number[]
```

**See Also:** [`controllabilityGramian`](../a-c/controllabilityGramian.md) · [`covar`](../a-c/covar.md) · [`dlyapchol`](../d/dlyapchol.md) · [`gram`](gram.md) · [`lyapchol`](../l-m/lyapchol.md) · [`observabilityGramian`](../n-o/observabilityGramian.md)
<!-- END GENERATED -->

Hankel singular values of a model, largest first.

## Details

- Each unstable mode counts as `Infinity`, and the finite values belong to the stable part.
- The values are the singular values of `Ro Rc^T` from square-root Gramian factors, so small values keep their accuracy.
- Returns one value per state.
- A first-order system with input gain `2` and unit output has the single value `1`.

## Examples

### Basic Examples

```ts
Math.round(hsvd(ss([[-1]], [[2]], [[1]], [[0]]))[0] * 1e6) / 1e6; // => 1
```

## See Also

[`gram`](gram.md), [`balreal`](../a-c/balreal.md), [`balred`](../a-c/balred.md).
