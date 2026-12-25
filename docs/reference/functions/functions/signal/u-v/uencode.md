# uencode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
uencode(u: number, n: number, v?: number, signFlag?: 'unsigned' | 'signed'): number
uencode(u: RealSeq, n: number, v?: number, signFlag?: 'unsigned' | 'signed'): number[]
uencode(u: readonly (readonly number[])[], n: number, v?: number, signFlag?: 'unsigned' | 'signed'): number[][]
uencode(u: number | RealSeq | readonly (readonly number[])[], n: number, v: number = 1, signFlag: 'unsigned' | 'signed' = 'unsigned'): number | number[] | number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Quantize and encode floating-point inputs as n-bit integers.

## Details

- `uencode(u, n, v?, signFlag?)` maps `[-v, v]` uniformly onto `[0, 2^n - 1]` (`'unsigned'`, default) or `[-2^(n-1), 2^(n-1) - 1]` (`'signed'`) and saturates values outside `[-v, v]`, matching MATLAB `uencode`.
- `n` is the bit depth in `[2, 32]` and `v` the positive peak magnitude (default 1).
- A scalar, a vector or a matrix in, the same shape out.

## Examples

### Basic Examples

```ts
uencode(0.75, 3); // => 7
```

### Scope

```ts
uencode([-0.5, 0.5], 3, 1, 'signed'); // => [-2, 2]
```

## See Also

[`udecode`](udecode.md) decodes the integers back, and [`quantize`](../q/quantize.md) snaps to levels without an encoding.
