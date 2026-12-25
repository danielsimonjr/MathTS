# barcodeRecognize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/barcode-recognize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/barcode-recognize.ts)

**Surfaces:** functions export

**Usage**

```ts
barcodeRecognize(image: RasterImage, options: BarcodeRecognizeOptions = {}): BarcodeResult[]
```

<!-- END GENERATED -->

Recognizes 1-D barcodes in an image (Wolfram `BarcodeRecognize`).

## Details

- `barcodeRecognize(image, options?)` scans `options.scanLines` (default `32`) horizontal lines of the intensity raster, decodes the supported formats (all by default, or the subset in `options.formats`), and returns one result record per decoded barcode (empty list when none).
- Unknown format names throw.

## Examples

### Basic Examples

A blank image decodes to nothing.

```ts
barcodeRecognize([
  [0.9, 0.9],
  [0.9, 0.9],
]).length; // => 0
```

## See Also

[`imageLines`](../i-2/imageLines.md) exposes the line structure this scans.
