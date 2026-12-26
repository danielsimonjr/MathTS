# @danielsimonjr/mathts-image

Image processing for [MathTS](https://github.com/danielsimonjr/MathTS). Work with nested numeric arrays directly, without installing the full functions package.

## Install

```sh
npm install @danielsimonjr/mathts-image
```

## Example

```ts node
import { horzflip, integralImage } from '@danielsimonjr/mathts-image';

const pixels = [
  [1, 2],
  [3, 4],
];
console.log(horzflip(pixels)); // [[2, 1], [4, 3]]
console.log(integralImage(pixels)); // [[0, 0, 0], [0, 1, 3], [0, 4, 10]]
```

## API

The package includes spatial and frequency-domain filters, image transforms, morphology,
segmentation, feature detection, region measurements and color operations. It also exports
the TypeScript types `Image2D`, `Image3D`, `NDImage` and the options for individual operations.

Existing imports from `@danielsimonjr/mathts-functions` continue to work. Both packages
expose the same image operations.
