# pole

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
pole(sys: LtiModelInput): ComplexPoint[]
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md)
<!-- END GENERATED -->

Poles of a model.

## Details

- Returns a sorted array of complex poles, each a record with `re` and `im`.
- The poles are the eigenvalues of `A` for a state-space model, and the roots of the denominator for a transfer function.
- A descriptor model is read through its generalized eigenvalues.
- [`damp`](../d/damp.md) also reports the natural frequency and the damping ratio of each pole.

## Examples

### Basic Examples

```ts
pole(tf([1], [1, 3, 2])); // => [{"re":-2,"im":0},{"re":-1,"im":0}]
```

## See Also

[`zero`](../t-z/zero.md), [`damp`](../d/damp.md), [`isStableSystem`](../i-k/isStableSystem.md).
