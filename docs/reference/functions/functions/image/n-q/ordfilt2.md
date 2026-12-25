# ordfilt2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/median-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/median-order.ts)

**Surfaces:** functions export

**Usage**

```ts
ordfilt2(image: Image2D, order: number, domain: Image2D, options: Ordfilt2Options = {}): Image2D
```

**See Also:** [`medfilt2`](../m/medfilt2.md) · [`medfilt3`](../m/medfilt3.md) · [`medianFilter`](../m/medianFilter.md) · [`modefilt`](../m/modefilt.md)
<!-- END GENERATED -->

Order-statistic filter over a domain mask (MATLAB `ordfilt2`).

## Details

- `ordfilt2(image, order, domain, options?)` collects the pixels where `domain` is nonzero, sorts them, and writes the element at 1-based `order`; `order` must not exceed the active count.
- `options.offsets` is an additive matrix `S` with the domain's shape, added per neighbourhood position before sorting (MATLAB `S` parameter).
- `options.padding` is `'zeros'` (default), `'symmetric'`, or a canonical mode name.

## Examples

### Basic Examples

Order 4 over a full 2x2 domain is the maximum.

```ts
ordfilt2(
  [
    [1, 2],
    [3, 4],
  ],
  4,
  [
    [1, 1],
    [1, 1],
  ]
); // => [[4,4],[4,4]]
```

### Possible Issues

An `order` greater than the number of active domain pixels throws.

## See Also

[`rankFilter`](../r/rankFilter.md) is the N-D SciPy form, and [`medfilt2`](../m/medfilt2.md) fixes the order to the median.
