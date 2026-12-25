# iradon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/radon-projection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/radon-projection.ts)

**Surfaces:** functions export

**Usage**

```ts
iradon(R: Image2D, theta?: number | readonly number[], options: IradonOptions = {}): number[][]
```

**See Also:** [`radon`](../r/radon.md)
<!-- END GENERATED -->

Inverse Radon (filtered back-projection) reconstruction (MATLAB `iradon`).

## Details

- `iradon(R, theta?, options?)` reconstructs the image from the projection matrix `R`, one column per angle; `theta` may be a single degree step (default `180 / cols`) or the explicit angle list, and `options` carries interpolation and output scaling.
- The output shape follows the projection geometry.

## Examples

### Basic Examples

Back-project the single-angle projections.

```ts
iradon(
  radon(
    [
      [1, 2],
      [3, 4],
    ],
    [0]
  ).R,
  [0]
).map(function (r) {
  return r.length;
}); // => [4,4,4,4]
```

## See Also

[`radon`](../r/radon.md) is the forward projection, and [`ifanbeam`](../i-1/ifanbeam.md) reconstructs fan-beam scans.
