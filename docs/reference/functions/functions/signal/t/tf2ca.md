# tf2ca

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
tf2ca(b: RealVec, a: RealVec): CoupledAllpass
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`ca2tf`](../c-1/ca2tf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2cl`](tf2cl.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Coupled allpass form of a transfer function.

## Details

- `tf2ca(b, a)` decomposes the transfer function as `H = (β1 A1 + β2 A2) / 2` and returns `{ d1, d2, beta }`, matching MATLAB `tf2ca`.
- An odd-order lowpass or highpass gives two real allpass denominators; an even order gives complex ones with `d2 = conj(d1)`.

## Examples

### Basic Examples

```ts
const e5 = ellip(5, 1, 40, 0.4);
tf2ca(e5.b, e5.a).d1.length; // => 3
```

## See Also

[`ca2tf`](../c-1/ca2tf.md) reverses it, and [`tf2cl`](tf2cl.md) gives the lattice form.
