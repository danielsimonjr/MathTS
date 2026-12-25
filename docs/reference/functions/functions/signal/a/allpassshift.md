# allpassshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpassshift(wo: number, wt: number): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Real frequency-shift allpass mapping.

## Details

- `allpassshift(wo, wt)` is the second-order mapping that moves the feature at `wo` to `wt` and the zero frequency of the prototype to a band center, matching MATLAB `allpassshift`.

## Examples

### Basic Examples

```ts
allpassshift(0.25, 0.75).num; // => [-1, -0.41421356237309503, 0]
```

## See Also

[`allpassshiftc`](allpassshiftc.md) is the complex shift.
