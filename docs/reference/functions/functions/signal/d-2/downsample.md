# downsample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/upfirdn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/upfirdn.ts)

**Surfaces:** functions export

**Usage**

```ts
downsample<T>(x: ArrayLike<T>, n: number, phase = 0): T[]
```

**See Also:** [`upfirdn`](../u-v/upfirdn.md)
<!-- END GENERATED -->

Downsample a signal.

## Details

- `downsample(x, n, phase?)` keeps every `n`-th sample starting at the `phase` offset.
- The result has `ceil((x.length - phase) / n)` samples.

## Examples

### Basic Examples

```ts
downsample([1, 2, 3, 4], 2); // => [1, 3]
```

## See Also

[`upfirdn`](../u-v/upfirdn.md) combines this with upsampling and a filter.
