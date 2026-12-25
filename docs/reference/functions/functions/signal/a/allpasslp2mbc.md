# allpasslp2mbc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2mbc(wo: number, wt: readonly number[]): AllpassMapping<Complex>
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Real lowpass to complex multiband allpass mapping.

## Details

- `allpasslp2mbc(wo, wt)` maps the prototype to the pass bands `[wt[0], wt[1]]`, `[wt[2], wt[3]]`, … of the pair edges; the order is their number (MATLAB `allpasslp2mbc`).

## Examples

### Basic Examples

```ts
allpasslp2mbc(0.25, [0.2, 0.4]).num.length; // => 2
```

## See Also

[`allpasslp2mb`](allpasslp2mb.md) is the real form.
