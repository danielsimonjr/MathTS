# discreteInputOutputModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/input-output-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/input-output-response.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteInputOutputModel(steps: readonly InputOutputStep[], options: { inputs?: number; dt?: number } = {}): DiscreteInputOutputModel
```

**See Also:** [`inputOutputResponse`](../i-k/inputOutputResponse.md)
<!-- END GENERATED -->

Discrete-time model defined by one output function per step.

## Details

- Step `k` maps the present input `u[k]` and the past inputs `u[0..k-1]` to the output `y[k]`.
- The model is defined for as many steps as there are functions.
- `options.inputs` sets the number of inputs and `options.dt` the sample period, both defaulting to `1`.
- `.respond(u)` and [`inputOutputResponse`](../i-k/inputOutputResponse.md) simulate the model.

## Examples

### Basic Examples

```ts
discreteInputOutputModel([(u) => u[0], (u, past) => u[0] + past[0][0]]).respond([1, 2]); // => [[1],[3]]
```

## See Also

[`inputOutputResponse`](../i-k/inputOutputResponse.md), [`dlsim`](dlsim.md).
