# ftrans2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/freq-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/freq-design.ts)

**Surfaces:** functions export

**Usage**

```ts
ftrans2(b: readonly number[], t: Image2D = [ [1 / 8, 1 / 4, 1 / 8], [1 / 4, -1 / 2, 1 / 4], [1 / 8, 1 / 4, 1 / 8], ]): Image2D
```

**See Also:** [`freqz2`](freqz2.md) · [`fsamp2`](fsamp2.md) · [`fwind1`](fwind1.md) · [`fwind2`](fwind2.md)
<!-- END GENERATED -->

Transforms a 1-D FIR filter to 2-D by the McClellan transform (MATLAB `ftrans2`).

## Details

- `ftrans2(b, t?)` lifts the odd-length type-1 FIR coefficients `b` to 2-D through the transform matrix `t` (default the McClellan diamond); `b` must have odd length.

## Examples

### Basic Examples

A symmetric 3-tap transforms to a diamond kernel of total weight 4.

```ts
ftrans2([1, 2, 1])
  .flat(Infinity)
  .reduce(function (a, b) {
    return a + b;
  }, 0); // => 4
```

## See Also

[`fwind1`](fwind1.md) designs with frequency-sampled windows instead.
