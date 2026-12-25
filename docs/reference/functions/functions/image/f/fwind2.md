# fwind2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/freq-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/freq-design.ts)

**Surfaces:** functions export

**Usage**

```ts
fwind2(Hd: Image2D, win: Image2D): Image2D
```

**See Also:** [`freqz2`](freqz2.md) · [`fsamp2`](fsamp2.md) · [`ftrans2`](ftrans2.md) · [`fwind1`](fwind1.md)
<!-- END GENERATED -->

Designs a 2-D FIR filter with a 2-D window (MATLAB `fwind2`).

## Details

- `fwind2(Hd, win)` crops the centred ideal response to the window's size, multiplies by `win`, and re-transforms to the spatial kernel, whose size equals the window's.

## Examples

### Basic Examples

A 1x1 window yields a 1x1 kernel.

```ts
fwind2(
  [
    [1, 0],
    [0, 1],
  ],
  [[1]]
).length; // => 1
```

## See Also

[`fwind1`](fwind1.md) builds the window from two 1-D vectors.
