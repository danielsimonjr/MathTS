# sos2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sos2tf(sos: NativeMatrixInput<ReadonlyArray<readonly number[]>>): { b: number[]; a: number[]; }
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Second-order sections to a transfer function.

## Details

- `sos2tf(sos)` multiplies the sections `[b0, b1, b2, a0, a1, a2]` into `{ b, a }`; the result keeps the first coefficients as they are.

## Examples

### Basic Examples

```ts
sos2tf([[1, 1, 0, 1, -0.5, 0]]); // => { b: [1, 1, 0], a: [1, -0.5, 0] }
```

## See Also

[`tf2sos`](../t/tf2sos.md) is the forward factorization.
