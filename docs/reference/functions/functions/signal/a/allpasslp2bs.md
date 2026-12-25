# allpasslp2bs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2bs(wo: number, wt: readonly number[]): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to bandstop allpass mapping.

## Details

- `allpasslp2bs(wo, wt)` is the second-order mapping that moves `wo` to `wt[0]` and `-wo` to `wt[1]`, matching MATLAB `allpasslp2bs`.

## Examples

### Basic Examples

```ts
allpasslp2bs(0.5, [0.2, 0.4]).num.length; // => 3
```

## See Also

[`allpasslp2bp`](allpasslp2bp.md) is the bandpass mapping.
