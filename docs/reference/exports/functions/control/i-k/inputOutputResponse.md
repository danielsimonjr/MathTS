# inputOutputResponse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/input-output-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/input-output-response.ts)

**Surfaces:** functions export

**Usage**

```ts
inputOutputResponse(sys: | LtiModelInput | DelayStateSpaceModel | DescriptorStateSpaceModel | DiscreteInputOutputModel | SimulatableSystem, u: ResponseInput, t: ControlVectorInput, options: InputOutputResponseOptions = {}): InputOutputResponseResult
```

**See Also:** [`discreteInputOutputModel`](../d/discreteInputOutputModel.md)
<!-- END GENERATED -->

Simulate a system for given inputs.

## Details

- Accepts LTI, delay, descriptor, nonlinear and [`discreteInputOutputModel`](../d/discreteInputOutputModel.md) models.
- `u` is a function of time or samples at the times `t`, and `t` starts at `0` and increases.
- A continuous nonlinear model is integrated with the DOP853 method between the requested times, so an input may jump at a time point of `t`.
- `options` sets `x0`, `rtol` and `atol`; the result holds `{ t, y, x, u }`.

## Examples

### Basic Examples

```ts
Math.round(inputOutputResponse(tf([1], [1, 1]), () => 1, [0, 1]).y[1] * 1e6) / 1e6; // => 0.632121
```

## See Also

[`discreteInputOutputModel`](../d/discreteInputOutputModel.md), [`lsim`](../l-m/lsim.md), [`stateResponse`](../s-1/stateResponse.md).
