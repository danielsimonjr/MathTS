# freqz2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/freq-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/freq-design.ts)

**Surfaces:** functions export

**Usage**

```ts
freqz2(h: Image2D, nOrDims?: number | readonly number[], n2OrFy?: number | readonly number[]): Freqz2Result
```

**See Also:** [`fsamp2`](fsamp2.md) · [`ftrans2`](ftrans2.md) · [`fwind1`](fwind1.md) · [`fwind2`](fwind2.md)
<!-- END GENERATED -->

Frequency response of a 2-D FIR kernel (MATLAB `freqz2`).

## Details

- `freqz2(h, nOrDims?, n2OrFy?)` returns `{ real, imag, magnitude, fx, fy }` — the DFT of the kernel re-centred on the frequency grid, at sizes `nOrDims`/`n2OrFy` (default the kernel size) or along explicit frequency vectors.

## Examples

### Basic Examples

The real part grid keeps the requested size.

```ts
freqz2(
  [
    [1, 1],
    [1, 1],
  ],
  2,
  2
).real.length; // => 2
```

## See Also

[`fsamp2`](fsamp2.md) designs a kernel from a desired response — the inverse direction.
