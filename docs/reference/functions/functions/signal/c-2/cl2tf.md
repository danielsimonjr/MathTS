# cl2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
cl2tf(k1: readonly ComplexRootInput[] | RealVec, k2: readonly ComplexRootInput[] | RealVec, beta?: ComplexRootInput | CoupledPhase): CoupledTransfer
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`ca2tf`](../c-1/ca2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2ca`](../t/tf2ca.md) · [`tf2cl`](../t/tf2cl.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Coupled allpass lattice to transfer function.

## Details

- `cl2tf(k1, k2, beta?)` combines the two allpass lattices whose reflection coefficients are `k1` and `k2` into the transfer function, matching MATLAB `cl2tf`.

## Examples

### Basic Examples

```ts
const e5 = ellip(5, 1, 40, 0.4);
const cl = tf2cl(e5.b, e5.a);
cl2tf(cl.k1, cl.k2).b.length; // => 6
```

## See Also

[`tf2cl`](../t/tf2cl.md) builds the lattice decomposition.
