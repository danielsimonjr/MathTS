# allpassbpc2bpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpassbpc2bpc(wo: readonly number[], wt: readonly number[]): AllpassMapping<Complex>
```

**See Also:** [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Complex bandpass to complex bandpass allpass mapping.

## Details

- `allpassbpc2bpc(wo, wt)` is the first-order complex mapping that moves the band edges `wo` to `wt`, matching MATLAB `allpassbpc2bpc`.

## Examples

### Basic Examples

```ts
allpassbpc2bpc([0.25, 0.75], [0.3, 0.7]).num.length; // => 2
```

## See Also

[`allpasslp2bpc`](allpasslp2bpc.md) starts from a lowpass instead.
