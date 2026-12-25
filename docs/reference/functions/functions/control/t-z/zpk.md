# zpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
zpk(zerosOrSys: LtiModel | StateSpaceRecord | readonly ControlComplexInput[], poles?: readonly ControlComplexInput[], gain?: number, dtOrOpts?: DtOrOptions): ZerosPolesGainModel
```

**See Also:** [`dlti`](../d/dlti.md) · [`isLtiModel`](../i-k/isLtiModel.md) · [`lti`](../l-m/lti.md) · [`ss`](../s-1/ss.md) · [`tf`](tf.md)
<!-- END GENERATED -->

Build a zero-pole-gain model, or convert a single-input single-output model to one.

## Details

- `zpk(zeros, poles, gain)` builds the model from real or complex roots.
- `zpk(sys)` converts a single-input single-output model.
- The last argument is the sample period, where `0` means continuous and a positive value discrete, or a model options record.
- A zero is stored as a complex record with `re` and `im`.

## Examples

### Basic Examples

```ts
const g = zpk([-1], [-2, -3], 4);
g.z; // => [{"re":-1,"im":0}]
g.k; // => 4
```

## See Also

[`tf`](tf.md), [`ss`](../s-1/ss.md), [`zpkdata`](zpkdata.md), [`zpk2ss`](zpk2ss.md).
