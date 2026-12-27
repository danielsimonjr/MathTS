# h2Norm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
h2Norm(sys: LtiModelInput): number
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`hinfNorm`](hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

H2 system norm of a model.

## Details

- Returns `Infinity` for an unstable model, and for a continuous-time model that is not strictly proper.
- The norm of `1 / (s + 1)` is `1 / sqrt(2)`.
- The model may be continuous or discrete time.
- [`ltiNorm`](../l-m/ltiNorm.md) selects the norm by argument.

## Examples

### Basic Examples

```ts
h2Norm(tf([1], [1, 1])); // => 0.7071067811865476
```

## See Also

[`ltiNorm`](../l-m/ltiNorm.md), [`hinfNorm`](hinfNorm.md), [`isStableSystem`](../i-k/isStableSystem.md).
