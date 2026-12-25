# allpasslp2bpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2bpc(wo: number, wt: readonly number[]): AllpassMapping<Complex>
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to complex bandpass allpass mapping.

## Details

- `allpasslp2bpc(wo, wt)` is the first-order complex mapping that moves `-wo` to `wt[0]` and `wo` to `wt[1]` (MATLAB `allpasslp2bpc`).

## Examples

### Basic Examples

```ts
allpasslp2bpc(0.25, [0.2, 0.4]).num.length; // => 2
```

## See Also

[`allpasslp2bsc`](allpasslp2bsc.md) is the complex bandstop mapping.
