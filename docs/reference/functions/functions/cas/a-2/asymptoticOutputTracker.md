# asymptoticOutputTracker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/exact-linearization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/exact-linearization.ts)

**Surfaces:** functions export

**Usage**

```ts
asymptoticOutputTracker(sys: ControlModelInput, references: readonly string[], poles: readonly ControlComplexInput[] | readonly (readonly ControlComplexInput[])[]): OutputTracker
```

**See Also:** [`carlemanLinearize`](../c-1/carlemanLinearize.md) · [`feedbackLinearize`](../f-2/feedbackLinearize.md) · [`stateTransformationLinearize`](../s-1/stateTransformationLinearize.md)
<!-- END GENERATED -->

The tracker of the relative degrees of an affine system.

## Details

- `asymptoticOutputTracker(sys, references, poles)` builds the control law and closed loop that make each output track its reference: the vector relative orders of the affine model decide the law.
- `sys` is a continuous square model that is affine in its inputs (or a linear one); `references` holds one expression in `t` per output, and `poles` the poles of the error dynamics, flat in output order or one list per output.

## Examples

### Basic Examples

Track a ramp with a single integrator and place the error pole at −1.

```ts
const model = ss([[0]], [[1]], [[1]], [[0]]);
const tracker = asymptoticOutputTracker(model, ['t'], [-1]);
tracker.relativeOrders; // => [1]
tracker.residualOrder; // => 0
```

`asymptoticOutputTracker` composes with `affineStateSpaceModel`: the tracker reads the vector relative orders from the model and returns the control law and closed loop.

## See Also

[`systemsModelVectorRelativeOrders`](../s-4/systemsModelVectorRelativeOrders.md), [`feedbackLinearize`](../f-2/feedbackLinearize.md), [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md).
