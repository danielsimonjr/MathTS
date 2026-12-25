# lqRegulatorTrain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulator-training.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulator-training.ts)

**Surfaces:** functions export

**Usage**

```ts
lqRegulatorTrain(env: TrainingEnvironment, weights: RegulatorWeights, options: RegulatorTrainOptions = {}): RegulatorTrainResult
```

<!-- END GENERATED -->

Train a linear-quadratic regulator from transitions of an environment.

## Details

- The regulator minimizes `sum x^T Q x + u^T R u + 2 x^T P u` without the model matrices.
- Each iteration applies the present gain with an exploration signal and fits the quadratic action value `Q(x, u)` to the Bellman equation by least squares.
- For a linear environment the gain converges to the gain of the discrete LQR design.
- Returns `{ feedbackGains, kernelMatrix, converged, feedbackGainsSequence, stateResponse, batchLength }`.
- `env` is a discrete or sampled continuous model, or `{ step, states, inputs }`.

## Examples

### Basic Examples

```ts
const r = lqRegulatorTrain(ss([[1.1]], [[1]], [[1]], [[0]], 1), [1, 1]);
Object.keys(r).sort(); // => ["batchLength","converged","feedbackGains","feedbackGainsSequence","kernelMatrix","stateResponse"]
```

## See Also

[`dlqr`](../d/dlqr.md), [`lqr`](lqr.md), [`lqgRegulator`](lqgRegulator.md).
