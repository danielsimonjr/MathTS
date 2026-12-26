# tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
tf(numOrSys: LtiModel | StateSpaceRecord | number | ControlVectorInput | readonly (readonly ControlVectorInput[])[], denOrDt?: ControlVectorInput | readonly (readonly ControlVectorInput[])[] | DtOrOptions, dtOrOpts?: DtOrOptions): TransferFunctionModel
```

**See Also:** [`dlti`](../d/dlti.md) · [`isLtiModel`](../i-k/isLtiModel.md) · [`lti`](../l-m/lti.md) · [`ss`](../s-1/ss.md) · [`zpk`](zpk.md)
<!-- END GENERATED -->

Build a transfer-function model, or convert an existing model to one.

## Details

- `tf(num, den)` builds the model from coefficient arrays in descending powers of `s` or `z`.
- `tf(k)` builds a static gain, and `tf(sys)` converts another model.
- The last argument is the sample period, where `0` means continuous and a positive value discrete, or a model options record.
- [`tfdata`](tfdata.md) reads the coefficients back.

## Examples

### Basic Examples

```ts
const g = tf([1], [1, 3, 2]);
g.den; // => [1,3,2]
```

### Scope

A positive sample period makes the model discrete:

```ts
tf([0.5], [1, -0.5], 0.1).dt; // => 0.1
```

## See Also

[`ss`](../s-1/ss.md), [`zpk`](zpk.md), [`tfdata`](tfdata.md), [`filt`](../e-h/filt.md).
