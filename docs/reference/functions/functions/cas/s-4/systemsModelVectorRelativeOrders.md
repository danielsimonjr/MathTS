# systemsModelVectorRelativeOrders

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/nonlinear-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/nonlinear-models.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelVectorRelativeOrders(sys: ControlModelInput): number[]
```

**See Also:** [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md) · [`nonlinearStateSpaceModel`](../n-o/nonlinearStateSpaceModel.md) · [`stateSpaceTransform`](../s-1/stateSpaceTransform.md) · [`systemsModelLinearity`](systemsModelLinearity.md)
<!-- END GENERATED -->

The vector relative orders of an affine model.

## Details

- `systemsModelVectorRelativeOrders(sys)` returns one relative order per output of the model; the orders decide the feedback linearization and the tracker.

## Examples

### Basic Examples

```ts
systemsModelVectorRelativeOrders(
  nonlinearStateSpaceModel({ f: ['w', '-9.81 * sin(q) + u'], g: ['q'] }, ['q', 'w'], ['u'])
); // => [2]
```

### See Also

`[feedbackLinearize](../f-2/feedbackLinearize.md)`, `[asymptoticOutputTracker](../a-2/asymptoticOutputTracker.md)`, `[systemsModelLinearity](systemsModelLinearity.md)`
