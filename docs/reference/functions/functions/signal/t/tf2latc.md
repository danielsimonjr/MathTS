# tf2latc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
tf2latc(b: RealVec | VectorMatrix, a?: RealVec | VectorMatrix): LatticeCoefficients
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Transfer function to lattice coefficients.

## Details

- `tf2latc(b, a?)` converts the FIR filter (one argument) or the IIR transfer function to `{ k, v }`: the reflection coefficients, and the ladder taps of the IIR case (MATLAB `tf2latc`).

## Examples

### Basic Examples

```ts
tf2latc([1, 0.5]); // => { k: [0.5], v: [] }
```

## See Also

[`latc2tf`](../l/latc2tf.md) reverses it.
