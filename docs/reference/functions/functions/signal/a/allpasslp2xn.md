# allpasslp2xn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2xn(wo: readonly number[], wt: readonly number[], pass?: MappingBand): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Real lowpass to multipoint allpass mapping.

## Details

- `allpasslp2xn(wo, wt, pass?)` maps the feature at `wo[i]` to `wt[i]`, point by point; the order is the number of points, which is also the number of replicas of the prototype around the unit circle (MATLAB `allpasslp2xn`).

## Examples

### Basic Examples

```ts
allpasslp2xn([0.5], [0.5]).num.length; // => 2
```

## See Also

[`allpasslp2xc`](allpasslp2xc.md) is the complex multipoint form.
