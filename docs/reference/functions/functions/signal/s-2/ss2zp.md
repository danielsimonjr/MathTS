# ss2zp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ss2zp(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>, CInput: NativeMatrixInput<number[][]>, DInput: NativeMatrixInput<number[][]>, iu = 0): ZpkFilter
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

State space to zero-pole-gain.

## Details

- `ss2zp(A, B, C, D, iu?)` converts the state-space system (or its input column `iu`) to `{ z, p, k }`, matching MATLAB `ss2zp`.

## Examples

### Basic Examples

```ts
ss2zp([[1]], [[0]], [[0]], [[1]]).k; // => 1
```

## See Also

[`ss2sos`](ss2sos.md) factors the sections instead.
