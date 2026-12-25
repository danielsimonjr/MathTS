# carlemanLinearize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/control-symbolic/exact-linearization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/control-symbolic/exact-linearization.ts)

**Surfaces:** functions export

**Usage**

```ts
carlemanLinearize(sys: ControlModelInput, order: number): CarlemanLinearization
```

**See Also:** [`asymptoticOutputTracker`](../a-2/asymptoticOutputTracker.md) · [`feedbackLinearize`](../f-2/feedbackLinearize.md) · [`stateTransformationLinearize`](../s-1/stateTransformationLinearize.md)
<!-- END GENERATED -->

The Carleman linearization of an affine model.

## Details

- `carlemanLinearize(sys, order)` lifts the affine model into a linear (bilinear with inputs) system whose new states are the monomials of the state deviations up to the total degree `order`; higher monomials are dropped, and the first `n` new states approximate the old states.
- `sys` is an affine or linear model, such as the result of `affineStateSpaceModel`, at an equilibrium.

## Examples

### Basic Examples

```ts
carlemanLinearize(affineStateSpaceModel({ a: ['-x + x^2'], b: [['1']], c: ['x'] }, ['x']), 2).A; // => [[-1, 1], [0, -2]]
```

### See Also

`affineStateSpaceModel`, `asymptoticOutputTracker`, `feedbackLinearize`

### See Also`[affineStateSpaceModel](../a-1/affineStateSpaceModel.md)`, `[asymptoticOutputTracker](../a-2/asymptoticOutputTracker.md)`, `[feedbackLinearize](../f-2/feedbackLinearize.md)`
