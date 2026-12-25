# ss2sos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ss2sos(A: NativeMatrixInput<number[][]>, B: NativeMatrixInput<number[][]>, C: NativeMatrixInput<number[][]>, D: NativeMatrixInput<number[][]>, iu = 0, orderOrOpts?: 'up' | 'down' | SosConvertOptions, scaleArg?: 'none' | 'inf' | 'two' | 'one'):...
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

State space to second-order sections.

## Details

- `ss2sos(A, B, C, D, iu?, order?, scale?)` converts the state-space system to the SOS cascade, matching MATLAB `ss2sos`.

## Examples

### Basic Examples

```ts
ss2sos([[1]], [[0]], [[0]], [[1]]).length; // => 1
```

## See Also

[`sos2ss`](../s-1/sos2ss.md) is the inverse direction.
