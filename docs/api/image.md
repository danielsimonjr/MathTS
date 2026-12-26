# @danielsimonjr/mathts-image API reference

Install `@danielsimonjr/mathts-image` to use image processing on its own. Importing the same operations from `@danielsimonjr/mathts-functions` preserves their signatures and behavior.

```sh
npm install @danielsimonjr/mathts-image
```

## Example

```ts
import { integralImage, type Image2D } from '@danielsimonjr/mathts-image';

const pixels: Image2D = [
  [1, 2],
  [3, 4],
];
const sums = integralImage(pixels);
console.log(sums[2][2]); // 10
```

`integralImage` adds a leading row and column of zeros. Each remaining entry gives the sum of the rectangle from the top left through the corresponding pixel.

## Finding an operation

| Task                              | Examples                                            |
| --------------------------------- | --------------------------------------------------- |
| Pad, reflect, or measure an image | `padarray`, `horzflip`, `vertflip`, `integralImage` |
| Filter a grid or volume           | `ndConvolve`, `gaussianFilter`, `imgaussfilt3`      |
| Convert a point spread function   | `psf2otf`, `otf2psf`                                |
| Transform an image                | `dct2`, `wave2d`, `iwave2d`                         |
| Adjust pixel values               | `imageThreshold`, `imageScale`, `rgbToGray`         |

See the [public API index](./API.md) for the complete list of operations, signatures and links to individual reference pages. The [package entry point](../../image/src/index.ts) also lists the exported image types and options.
