# momentInvariant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
momentInvariant(M: Image2D): number[]
```

**See Also:** [`concomp`](../c/concomp.md) · [`distform`](../d-e/distform.md) · [`regGrow`](../r/regGrow.md) · [`shapeFeatures`](../s-v/shapeFeatures.md)
<!-- END GENERATED -->

Central-moment invariants of an image (Mathcad `momentinvariant`).

## Details

- `momentInvariant(M)` treats the image as a mass map, drops zero and negative weights, and computes the seven classic Hu moment invariants (orders up to 3) as one number array.
- An image with non-finite values or a non-positive mass sum throws.

## Examples

### Basic Examples

The invariant vector holds seven numbers.

```ts
momentInvariant([
  [1, 2],
  [3, 4],
]).length; // => 7
```

## See Also

[`shapeFeatures`](../s-v/shapeFeatures.md) reports geometric shape properties per label.
