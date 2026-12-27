# filt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
filt(num: ControlVectorInput, den: ControlVectorInput, Ts: number | LtiSystemOptions = 1): TransferFunctionModel
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`gensig`](gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Discrete-time filter from polynomials in `z^-1`, as MATLAB `filt` builds one.

## Details

- `num` and `den` hold ascending powers of `z^-1`, which is the digital-signal-processing convention.
- The result is a discrete-time transfer function in positive powers of `z`.
- `Ts` is the sample time in seconds and defaults to `1`, or a model options record.
- The numerator of `[0, 3]` over `[1, 4, 2]` becomes `[3, 0]` in positive powers.

## Examples

### Basic Examples

```ts
filt([0, 3], [1, 4, 2]).num; // => [3,0]
```

## See Also

[`tf`](../t-z/tf.md), [`c2d`](../a-c/c2d.md), [`dlti`](../d/dlti.md).
