# allpasslp2lp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpasslp2lp(wo: number, wt: number): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2mb`](allpasslp2mb.md) · [`allpasslp2mbc`](allpasslp2mbc.md)
<!-- END GENERATED -->

Real lowpass to lowpass allpass mapping.

## Details

- `allpasslp2lp(wo, wt)` builds `A(z) = (1 - α z^-1) / (z^-1 - α)` with `α = sin(π (wo - wt) / 2) / sin(π (wo + wt) / 2)`, matching MATLAB `allpasslp2lp`; `wo` and `wt` lie in `(0, 1)`.

## Examples

### Basic Examples

```ts
const a = allpasslp2lp(0.5, 0.25);
a.num; // => [1, -0.4142135623730951]
a.den; // => [-0.4142135623730951, 1]
```

## See Also

[`allpasslp2hp`](allpasslp2hp.md) is the highpass mapping of the same family.
