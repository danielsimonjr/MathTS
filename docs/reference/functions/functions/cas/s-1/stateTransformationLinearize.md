# stateTransformationLinearize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/exact-linearization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/exact-linearization.ts)

**Surfaces:** functions export

**Usage**

```ts
stateTransformationLinearize(sys: ControlModelInput): StateTransformationLinearization
```

**See Also:** [`asymptoticOutputTracker`](../a-2/asymptoticOutputTracker.md) · [`carlemanLinearize`](../c-1/carlemanLinearize.md) · [`feedbackLinearize`](../f-2/feedbackLinearize.md)
<!-- END GENERATED -->

Linearizing state coordinates.

## Details

- `stateTransformationLinearize(sys)` searches for coordinates in which the model is linear and returns `{ coordinates, linearSystem }`; it throws a RangeError when no such coordinates exist.

## Examples

### Basic Examples

```ts
const model = affineStateSpaceModel({ a: ['x'], b: [['1']], c: ['x'] }, ['x']);
stateTransformationLinearize(model).coordinates; // => ['x']
```

## See Also

[`feedbackLinearize`](../f-2/feedbackLinearize.md), [`carlemanLinearize`](../c-1/carlemanLinearize.md), [`affineStateSpaceModel`](../a-1/affineStateSpaceModel.md)
