# latc2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
latc2tf(k: RealVec | VectorMatrix, vOrType?: RealVec | VectorMatrix | 'fir' | 'min' | 'max' | 'allpole' | 'allpass' | 'iir'): BaFilter
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Lattice coefficients to a transfer function.

## Details

- `latc2tf(k, v?)` converts the reflection coefficients `k` (and optional ladder taps `v`) back into `{ b, a }`, matching MATLAB `latc2tf`.

## Examples

### Basic Examples

```ts
latc2tf([0.5]); // => { b: [1, 0.5], a: [1] }
```

## See Also

[`tf2latc`](../t/tf2latc.md) is the forward conversion.
