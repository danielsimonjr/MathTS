# iirlp2xc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2xc(b: CoefficientInput, a: CoefficientInput, wo: readonly number[], wt: readonly number[]): TransformedFilter<Complex>
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR transform by a complex multipoint mapping.

## Details

- `iirlp2xc(b, a, wo, wt)` maps the pairs of source points `wo` to the pairs `wt` (the same even number of each), through a complex allpass mapping (MATLAB `iirlp2xc`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2xc([1], [1, 0.5], [0.2, 0.6], [0.3, 0.7]).b.length; // => 2
```

## See Also

[`iirlp2xn`](iirlp2xn.md) is the real multipoint form.
