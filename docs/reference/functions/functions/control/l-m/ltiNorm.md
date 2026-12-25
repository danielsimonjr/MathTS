# ltiNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ltiNorm(sys: LtiModelInput, p: LtiNormType = 2, tol = 1e-9): number
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

LTI system norm, selecting H2 or H-infinity.

## Details

- `p` is `2` or `'H2'` (default) for the H2 norm, and `Infinity`, `'inf'` or `'Hinf'` for the H-infinity norm.
- `tol` is the relative accuracy of the H-infinity computation and defaults to `1e-9`.
- The name avoids a collision with the vector and matrix `norm` of the functions package, and every model also exposes `.norm(p)`.
- The H2 norm of `1 / (s + 1)` is `0.7071067811865476` and its H-infinity norm is `1`.

## Examples

### Basic Examples

```ts
ltiNorm(tf([1], [1, 1]), 2); // => 0.7071067811865476
ltiNorm(tf([1], [1, 1]), Infinity); // => 1
```

## See Also

[`h2Norm`](../e-h/h2Norm.md), [`hinfNorm`](../e-h/hinfNorm.md), [`isStableSystem`](../i-k/isStableSystem.md).
