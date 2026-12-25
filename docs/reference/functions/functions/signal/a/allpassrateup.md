# allpassrateup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/allpass-mappings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/allpass-mappings.ts)

**Surfaces:** functions export

**Usage**

```ts
allpassrateup(n: number): AllpassMapping
```

**See Also:** [`allpassbpc2bpc`](allpassbpc2bpc.md) · [`allpasslp2bp`](allpasslp2bp.md) · [`allpasslp2bpc`](allpasslp2bpc.md) · [`allpasslp2bs`](allpasslp2bs.md) · [`allpasslp2bsc`](allpasslp2bsc.md) · [`allpasslp2hp`](allpasslp2hp.md) · [`allpasslp2lp`](allpasslp2lp.md) · [`allpasslp2mb`](allpasslp2mb.md)
<!-- END GENERATED -->

Frequency-rate-up allpass mapping.

## Details

- `allpassrateup(n)` builds `A(z) = z^n`, which repeats the prototype response `n` times around the unit circle, matching MATLAB `allpassrateup`.

## Examples

### Basic Examples

```ts
allpassrateup(2).num; // => [1, 0, 0]
```

## See Also

[`allpassshift`](allpassshift.md) shifts the response instead of repeating it.
