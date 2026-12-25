# iirlp2bs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2bs(b: RealVec, a: RealVec, wo: number, wt: readonly number[]): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md) · [`iirlp2mb`](iirlp2mb.md)
<!-- END GENERATED -->

IIR lowpass to bandstop by the real allpass mapping.

## Details

- `iirlp2bs(b, a, wo, wt)` moves the prototype edge `wo` to the two edges `wt` of a stopband; the order doubles (MATLAB `iirlp2bs`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2bs([1], [1, 0.5], 0.5, [0.2, 0.4]).a.length; // => 3
```

## See Also

[`iirlp2bp`](iirlp2bp.md) is the bandpass conversion.
