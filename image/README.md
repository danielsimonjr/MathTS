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

## Camera and model adapters

Pass a callback explicitly to each async function. MathTS ships no model weights, opens no camera and makes no network requests. The application chooses the provider, handles consent and releases the camera. A provider can send pixels or prompts to a remote service, so use one you trust. Provider errors propagate to the caller.

Use normalized grayscale (height × width), RGB or RGBA (height × width × channels) arrays with finite values in [0, 1]. Supply zero-based pixel boxes as `[top, left, bottom, right]` with exclusive bottom and right edges. Scores must be in [0, 1].

```ts node
import { currentImage, imageCases } from '@danielsimonjr/mathts-image';

const frame = await currentImage(async () => [[0, 1]]);
const crops = await imageCases(frame, 'bright', async () => [
  { label: 'bright', score: 1, bounds: [0, 1, 1, 2] },
]);
console.log(crops); // [[[1]]]
```

Use `imageContents(frame, detect)` for detections and `imageIdentify(frame, classify)` for whole-frame labels. Both sort by descending confidence. Use `imageSynthesize(prompt, generate)` to validate the result of a generator. Convert byte samples by dividing by 255 before passing them in.
