# allpasslp2bsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2bsc(wo: number, wt: readonly number[]): AllpassMapping<Complex>
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to complex bandstop allpass mapping.

## Details

- `allpasslp2bsc(wo, wt)` is the first-order complex mapping that moves `wo` to `wt[0]` and `-wo` to `wt[1]` (MATLAB `allpasslp2bsc`).

## Examples

### Basic Examples

```ts
allpasslp2bsc(0.25, [0.2, 0.4]).num.length; // => 2
```

## See Also

[`allpasslp2bpc`](allpasslp2bpc.md) is the complex bandpass mapping.
