# tf2sos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
tf2sos(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix, orderOrOpts?: 'up' | 'down' | SosConvertOptions, scaleArg?: 'none' | 'inf' | 'two' | 'one'): number[][]
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Transfer function to second-order sections.

## Details

- `tf2sos(b, a, order?, scale?)` factors the filter into a cascade of biquads, matching `scipy.signal.tf2sos` and MATLAB `tf2sos`.

## Examples

### Basic Examples

```ts
tf2sos([1, 2, 1], [1, 0.5, 0.25]).length; // => 1
```

## See Also

[`sos2zp`](../s-2/sos2zp.md) factors the sections afterwards.
