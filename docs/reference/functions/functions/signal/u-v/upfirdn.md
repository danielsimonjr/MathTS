# upfirdn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/upfirdn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/upfirdn.ts)

**Surfaces:** functions export

**Usage**

```ts
upfirdn(h: RealVec, x: RealVec, up?: number, down?: number, opts?: UpfirdnOptions): number[]
upfirdn(h: RealVec | readonly ComplexRootInput[], x: unknown, up?: number, down?: number, opts?: UpfirdnOptions): unknown[]
upfirdn(h: unknown, x: unknown, up = 1, down = 1, opts?: UpfirdnOptions): unknown[]
```

**See Also:** [`downsample`](../d-2/downsample.md)
<!-- END GENERATED -->

Upsample, filter and downsample in one pass.

## Details

- `upfirdn(h, x, up?, down?, opts?)` zero-stuffs by `up`, filters with the FIR `h` and decimates by `down` in polyphase form, so only the products the output needs are computed (`scipy.signal.upfirdn`; MATLAB swaps the first two arguments).

## Examples

### Basic Examples

```ts
upfirdn([1, 1], [1, 2], 2, 2); // => [1, 2]
```

## See Also

[`designMultirateFIR`](../d-2/designMultirateFIR.md) designs the filter for a given rate change.
