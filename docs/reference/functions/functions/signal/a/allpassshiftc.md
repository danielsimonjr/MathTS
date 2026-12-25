# allpassshiftc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpassshiftc(wo: number, wt: number): AllpassMapping<Complex>
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Complex frequency-shift allpass mapping.

## Details

- `allpassshiftc(wo, wt)` turns the whole response by `wt - wo`, in complex coefficients (MATLAB `allpassshiftc`).
- `allpassshiftc(0, 0.5)` shifts a Hilbert transformer one way and `allpassshiftc(0, -0.5)` the other.

## Examples

### Basic Examples

```ts
allpassshiftc(0.25, 0.75).num.length; // => 2
```

## See Also

[`allpassshift`](allpassshift.md) is the real shift.
