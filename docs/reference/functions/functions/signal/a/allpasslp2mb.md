# allpasslp2mb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2mb(wo: number, wt: readonly number[], pass: MappingBand = 'pass'): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to multiband allpass mapping.

## Details

- `allpasslp2mb(wo, wt, pass?)` maps the prototype to `wt.length` band edges; the order is the number of edges, and `pass` chooses whether the edges open pass ('pass') or stop ('stop') bands (MATLAB `allpasslp2mb`).

## Examples

### Basic Examples

```ts
allpasslp2mb(0.5, [0.2, 0.4]).num.length; // => 3
```

## See Also

[`allpasslp2mbc`](allpasslp2mbc.md) is the complex form.
