# cpt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
cpt(x: unknown, opts?: CptOptions): number[][]
```

**See Also:** [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Local cosine packet transform.

## Details

- `cpt(x, opts?)` partitions the signal into blocks of `blockSize` samples (default `min(16, x.length)`), zero-pads the tail, and applies an orthonormal DCT-IV on each block, preserving the total signal energy.
- The result is the coefficients `[block][freq]`.
- `{ blockSize }` must be a positive integer.

## Examples

### Basic Examples

```ts
cpt([1, 2, 3, 4], { blockSize: 2 }); // => [[1.6892463972414664, -1.4650756326574839], [4.302372326994219, -2.547467832949878]]
```

## See Also

[`icpt`](../i-1/icpt.md) inverts it exactly.
