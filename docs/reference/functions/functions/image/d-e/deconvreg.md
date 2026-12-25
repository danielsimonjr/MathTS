# deconvreg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-deconv/wiener-reg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-deconv/wiener-reg.ts)

**Surfaces:** functions export

**Usage**

```ts
deconvreg(image: Image2D, psf: Image2D, options: DeconvregOptions = {}): DeconvregResult
```

**See Also:** [`deconvwnr`](deconvwnr.md)
<!-- END GENERATED -->

Constrained least-squares (Tikhonov) frequency-domain deconvolution with a searched regularization strength (MATLAB `deconvreg`).

## Details

- `deconvreg(image, psf, options?)` solves `min ||H*F - G|^2 + lagra*||L*F||^2` in the FFT domain, where `L` is the regularization operator (default: the 3x3 discrete Laplacian `[0,-1,0],[-1,4,-1],[0,-1,0]`).
- With `noisePower > 0`, the function finds the Lagrange multiplier `lagra` inside `lrRange` (default `[1e-9, 1e9]`) whose residual power `(1/N) * sum|H*F - G|^2` matches `noisePower`, by monotone log-space bisection (60 iterations).
- With `noisePower` `0` (default) `lagra` stays at `lrRange[0]` (`1e-9`), which is effectively the pure inverse filter.
- `noisePower >= the residual power at lrRange[1]` pins `lagra` to the upper end; `noisePower <= the residual at lrRange[0]` pins it to the lower end.
- Where the frequency denominator `|H|^2 + lagra*|L|^2` is zero the cell is set to `0`.
- The result is `{ image, lagra }`, a fresh image plus the multiplier actually used; a PSF or `regOp` larger than the image throws.

## Examples

### Basic Examples

```ts
deconvreg(
  [
    [2, 4, 6],
    [8, 10, 12],
    [14, 16, 18],
  ],
  [[2]]
).image; // => [[1.0000000090000012,2.00000000675,3.000000004500001],[4.000000002250002,4.999999999999999,5.999999997750001],[6.999999995500002,7.99999999325,8.999999991000003]]
deconvreg(
  [
    [2, 4, 6],
    [8, 10, 12],
    [14, 16, 18],
  ],
  [[2]]
).lagra; // => 1e-9
```

### Options

`noisePower` moves `lagra` up to match a target residual power.

```ts
deconvreg(
  [
    [2, 4, 6],
    [8, 10, 12],
    [14, 16, 18],
  ],
  [[2]],
  { noisePower: 1 }
).lagra; // => 0.030668402389269482
```

### Properties & Relations

The default operator is the Laplacian; pass any kernel no larger than the image as `regOp`.

```ts
deconvreg(
  [
    [2, 4],
    [6, 8],
  ],
  [[2]],
  { regOp: [[1]], lrRange: [0, 0] }
).image; // => [[1,2],[3,4]]
```

## See Also

[`deconvwnr`](deconvwnr.md) fixes the regularization per frequency from an NSR instead of searching one global multiplier, and [`deconvlucy`](deconvlucy.md) iterates a likelihood update.
