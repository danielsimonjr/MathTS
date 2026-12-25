# allpasslp2hp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2hp(wo: number, wt: number): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to highpass allpass mapping.

## Details

- `allpasslp2hp(wo, wt)` builds `A(z) = -(1 + α z^-1) / (z^-1 + α)` with `α = -cos(π (wo + wt) / 2) / cos(π (wo - wt) / 2)`, matching MATLAB `allpasslp2hp`.

## Examples

### Basic Examples

```ts
allpasslp2hp(0.5, 0.75).num; // => [-1, -0.41421356237309503]
```

## See Also

[`allpasslp2lp`](allpasslp2lp.md) is the lowpass mapping.
