# iirlp2bp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2bp(b: RealVec, a: RealVec, wo: number, wt: readonly number[]): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md) · [`iirlp2mb`](iirlp2mb.md)
<!-- END GENERATED -->

IIR lowpass to bandpass by the real allpass mapping.

## Details

- `iirlp2bp(b, a, wo, wt)` moves the prototype edge `wo` to the band between the `wt` edges; the order of the transformed filter doubles (MATLAB `iirlp2bp`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2bp([1], [1, 0.5], 0.5, [0.2, 0.4]).a.length; // => 3
```

## See Also

[`iirlp2bs`](iirlp2bs.md) is the bandstop conversion.
