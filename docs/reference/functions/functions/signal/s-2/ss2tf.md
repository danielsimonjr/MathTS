# ss2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ss2tf(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>, CInput: NativeMatrixInput<number[][]>, DInput: NativeMatrixInput<number[][]>): { num: number[]; den: number[] }
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`stepResponse`](stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

State space to a transfer function.

## Details

- `ss2tf(A, B, C, D, iu?)` computes the SISO transfer function `{ num, den }` of the state-space realization, with `num` without leading zeros (SciPy `ss2tf`).

## Examples

### Basic Examples

```ts
ss2tf([[1]], [[0]], [[0]], [[1]]); // => { num: [1, -1], den: [1, -1] }
```

## See Also

[`tf2ss`](../t/tf2ss.md) is the forward direction.
