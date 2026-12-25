# ca2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
ca2tf(d1: CoefficientInput, d2: CoefficientInput, beta?: ComplexRootInput | CoupledPhase): CoupledTransfer
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2ca`](../t/tf2ca.md) · [`tf2cl`](../t/tf2cl.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Transfer function of two coupled allpass filters.

## Details

- `ca2tf(d1, d2, beta?)` combines the two allpass filters whose denominators are `d1` and `d2` as `H = (conj(β) A1 + β A2) / 2`, matching MATLAB `ca2tf`.
- `beta` is a `Complex` value or a named phase constant; the result is `{ b, a, hd, h }`.

## Examples

### Basic Examples

```ts
const e5 = ellip(5, 1, 40, 0.4);
const ca = tf2ca(e5.b, e5.a);
ca2tf(ca.d1, ca.d2).b.length; // => 6
```

## See Also

[`tf2ca`](../t/tf2ca.md) builds the decomposition.
