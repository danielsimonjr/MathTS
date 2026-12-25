# ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
ss(aOrSys: LtiModel | StateSpaceRecord | AbcdMatrixInput, bOrDt?: AbcdMatrixInput | DtOrOptions, C?: AbcdMatrixInput, D?: AbcdMatrixInput, dtOrOpts?: DtOrOptions): StateSpaceModel
```

**See Also:** [`dlti`](../d/dlti.md) · [`isLtiModel`](../i-k/isLtiModel.md) · [`lti`](../l-m/lti.md) · [`tf`](../t-z/tf.md) · [`zpk`](../t-z/zpk.md)
<!-- END GENERATED -->

Build a state-space model, or convert an existing model to state space.

## Details

- `ss(A, B, C, D)` builds the model, and `ss(D)` builds a static gain.
- `ss(sys)` converts a transfer function or a zero-pole-gain model to state space.
- The last argument is the sample period, where `0` means continuous and a positive value discrete, or a model options record.
- The model is immutable, and [`ssdata`](ssdata.md) reads its matrices.

## Examples

### Basic Examples

```ts
const s = ss(
  [
    [-1, 0],
    [0, -2],
  ],
  [[1], [1]],
  [[1, 0]],
  [[0]]
);
s.A; // => [[-1,0],[0,-2]]
s.dt; // => 0
```

## See Also

[`tf`](../t-z/tf.md), [`zpk`](../t-z/zpk.md), [`ssdata`](ssdata.md), [`abcdNormalize`](../a-c/abcdNormalize.md).
