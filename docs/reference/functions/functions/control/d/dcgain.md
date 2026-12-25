# dcgain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
dcgain(sys: LtiModelInput): number | number[][]
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](damp.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md) · [`obsv`](../n-o/obsv.md)
<!-- END GENERATED -->

Steady-state gain of a model.

## Details

- Evaluates `H(0)` in continuous time and `H(1)` in discrete time.
- Returns a scalar for a single-input single-output model and a matrix for a multi-channel model.
- An integrator, which has a pole at `s = 0` or `z = 1`, reports `Infinity` or `-Infinity`.
- The gain of `4 / (s^2 + 3s + 2)` is `2`.

## Examples

### Basic Examples

```ts
dcgain(tf([4], [1, 3, 2])); // => 2
```

## See Also

[`evalfr`](../e-h/evalfr.md), [`freqresp`](../e-h/freqresp.md), [`tf`](../t-z/tf.md).
