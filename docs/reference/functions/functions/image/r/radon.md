# radon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/radon-projection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/radon-projection.ts)

**Surfaces:** functions export

**Usage**

```ts
radon(image: Image2D, theta?: readonly number[]): RadonResult
```

**See Also:** [`iradon`](../i-5/iradon.md)
<!-- END GENERATED -->

Radon (parallel-beam) transform of an image (MATLAB `radon`).

## Details

- `radon(image, theta?)` integrates line sums at each angle in `theta` (default: every degree `0..179`) about the image centre; the result is `{ R, xp }` with `R` the projection matrix (one column per angle) and `xp` the signed detector coordinate of each row.
- The projections are zero-padded to the image diagonal; non-integer angles are allowed.

## Examples

### Basic Examples

A 2x2 block projects to the padded width.

```ts
radon(
  [
    [1, 1],
    [1, 1],
  ],
  [0]
).R.length; // => 7
```

## See Also

[`iradon`](../i-5/iradon.md) reconstructs from the projections, and [`fanbeam`](../f/fanbeam.md) is the fan-beam acquisition.
