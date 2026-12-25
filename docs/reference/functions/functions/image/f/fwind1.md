# fwind1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/freq-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/freq-design.ts)

**Surfaces:** functions export

**Usage**

```ts
fwind1(Hd: Image2D, win1: readonly number[], win2?: readonly number[]): Image2D
```

**See Also:** [`freqz2`](freqz2.md) · [`fsamp2`](fsamp2.md) · [`ftrans2`](ftrans2.md) · [`fwind2`](fwind2.md)
<!-- END GENERATED -->

Designs a 2-D FIR filter with a separable window (MATLAB `fwind1`).

## Details

- `fwind1(Hd, win1, win2?)` samples the ideal response `Hd` and weights it by the 1-D windows (their outer product, or the 2-D window formed from `win1`/`win2`).

## Examples

### Basic Examples

A single-tap window returns the unwindowed ideal, up to centring.

```ts
fwind1(
  [
    [1, 0],
    [0, 1],
  ],
  [1]
).length; // => 1
```

## See Also

[`fwind2`](fwind2.md) takes a 2-D window directly, and [`fsamp2`](fsamp2.md) samples without a window.
