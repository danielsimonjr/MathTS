# imageEffect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-effects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-effects.ts)

**Surfaces:** functions export

**Usage**

```ts
imageEffect<T extends RasterImage>(image: T, effect: ImageEffectName, options: ImageEffectOptions = {}): T
```

<!-- END GENERATED -->

Named image effects (Wolfram `ImageEffect`).

## Details

- `imageEffect(image, effect, options?)` applies one of `'charcoal'`, `'embossing'`, `'fadedFrame'`, `'gaussianNoise'`, `'jitter'`, `'oilPainting'`, `'poissonNoise'`, `'posterization'`, `'saltPepperNoise'`, `'solarization'`; `options.amount` scales the main parameter, `options.angle` sets the embossing light, and `options.seed` makes random effects reproducible.

## Examples

### Basic Examples

Solarization keeps the raster shape.

```ts
imageEffect([[0.3, 0.7]], 'solarization').length; // => 1
```

## See Also

[`imnoise`](../i-4/imnoise.md) applies the noise models directly.
