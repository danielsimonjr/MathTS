# feedbackLinearize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/exact-linearization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/exact-linearization.ts)

**Surfaces:** functions export

**Usage**

```ts
feedbackLinearize(sys: ControlModelInput): FeedbackLinearization
```

**See Also:** [`asymptoticOutputTracker`](../a-2/asymptoticOutputTracker.md) · [`carlemanLinearize`](../c-1/carlemanLinearize.md) · [`stateTransformationLinearize`](../s-1/stateTransformationLinearize.md)
<!-- END GENERATED -->

The feedback-linearized coordinates and control law of an affine model.

## Details

- `feedbackLinearize(sys)` returns `{ relativeOrders, coordinates, decouplingMatrix, alpha, beta, linearSystem }` for a square affine model: the linearizing control law `u = beta*(v - alpha)` makes the system linear from `v` to the outputs.
- `sys` is the result of `affineStateSpaceModel` (or a linear model).

## Examples

### Basic Examples

```ts
const model = affineStateSpaceModel({ a: ['-x^2'], b: [['1']], c: ['x'] }, ['x']);
feedbackLinearize(model).relativeOrders; // => [1]
```

## See Also

[`stateTransformationLinearize`](../s-1/stateTransformationLinearize.md), [`asymptoticOutputTracker`](../a-2/asymptoticOutputTracker.md), [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md).
