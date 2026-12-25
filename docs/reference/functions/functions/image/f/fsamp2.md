# fsamp2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/freq-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/freq-design.ts)

**Surfaces:** functions export

**Usage**

```ts
fsamp2(Hd: Image2D): Image2D
```

**See Also:** [`freqz2`](freqz2.md) · [`ftrans2`](ftrans2.md) · [`fwind1`](fwind1.md) · [`fwind2`](fwind2.md)
<!-- END GENERATED -->

Designs a 2-D FIR filter from a frequency-sampling matrix (MATLAB `fsamp2`).

## Details

- `fsamp2(Hd)` treats `Hd` as the desired response on the centred frequency grid, inverse-transforms it, and returns the spatial kernel (centred, the same size).

## Examples

### Basic Examples

The response matrix sets the kernel's size.

```ts
fsamp2([
  [1, 2],
  [3, 4],
])[0].length; // => 2
```

## See Also

[`fwind1`](fwind1.md) and [`fwind2`](fwind2.md) window the ideal response instead.
