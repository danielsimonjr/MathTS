# ifanbeam

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fan-beam.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fan-beam.ts)

**Surfaces:** functions export

**Usage**

```ts
ifanbeam(F: Image2D, D: number, options: IfanbeamOptions = {}): number[][]
```

**See Also:** [`fan2para`](../f/fan2para.md) · [`fanbeam`](../f/fanbeam.md) · [`para2fan`](../n-q/para2fan.md)
<!-- END GENERATED -->

Fan-beam reconstruction by regridding to parallel geometry (MATLAB `ifanbeam`).

## Details

- `ifanbeam(F, D, options?)` converts the fan-beam sinogram to parallel projections with [`fan2para`](../f/fan2para.md), then reconstructs with [`iradon`](../i-5/iradon.md); `options.interpolation`, `options.filter`, `options.frequencyScaling`, and `options.outputSize` pass to the back-projection.

## Examples

### Basic Examples

The reconstruction of this small scan is a square image.

```ts
ifanbeam(
  fanbeam(
    [
      [1, 1],
      [1, 1],
    ],
    20
  ).F,
  20
).length; // => 2
```

## See Also

[`fanbeam`](../f/fanbeam.md) acquires the scan, and [`iradon`](../i-5/iradon.md) reconstructs parallel data directly.
