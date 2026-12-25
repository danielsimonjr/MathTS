# allpasslp2xc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2xc(wo: readonly number[], wt: readonly number[]): AllpassMapping<Complex>
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Complex multipoint allpass mapping.

## Details

- `allpasslp2xc(wo, wt)` maps the feature at `wo[i]` to `wt[i]`; the order is half the number of points, because a complex mapping of order `M` is set at `2M` frequencies (MATLAB `allpasslp2xc`).

## Examples

### Basic Examples

```ts
allpasslp2xc([0.2, 0.6], [0.3, 0.7]).num.length; // => 2
```

## See Also

[`allpasslp2xn`](allpasslp2xn.md) is the real multipoint form.
