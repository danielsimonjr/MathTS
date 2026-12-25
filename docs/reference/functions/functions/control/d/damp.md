# damp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
damp(sysOrPoles: LtiModelInput | readonly ControlComplexInput[], dt = 0): DampResult
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`dcgain`](dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

Natural frequencies, damping ratios and time constants of a model or a pole array.

## Details

- Returns `{ poles, wn, zeta, timeConstant }`, sorted by ascending natural frequency.
- A discrete-time pole converts through `s = ln(z) / dt`, and `dt` sets that conversion for a raw pole array.
- The transfer function `4 / (s^2 + 2s + 4)` has two poles at natural frequency `2` with damping ratio `0.5`.
- A zero damping ratio reports an infinite time constant.

## Examples

### Basic Examples

```ts
const d = damp(tf([4], [1, 2, 4]));
d.wn; // => [2,2]
d.zeta; // => [0.5,0.5]
```

## See Also

[`pole`](../p-r/pole.md), [`isStableSystem`](../i-k/isStableSystem.md), [`stabilityMargins`](../s-1/stabilityMargins.md).
