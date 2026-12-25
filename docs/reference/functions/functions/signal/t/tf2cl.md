# tf2cl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
tf2cl(b: RealVec, a: RealVec): CoupledLattice
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`ca2tf`](../c-1/ca2tf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2ca`](tf2ca.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Transfer function to coupled allpass lattice.

## Details

- `tf2cl(b, a)` is `tf2ca` with the reflection coefficients `k1` and `k2` in place of the allpass denominators, matching MATLAB `tf2cl`.
- The result is `{ k1, k2, beta }`.

## Examples

### Basic Examples

```ts
const e5 = ellip(5, 1, 40, 0.4);
tf2cl(e5.b, e5.a).k1.length; // => 2
```

## See Also

[`cl2tf`](../c-2/cl2tf.md) reverses it.
