# iirlp2mbc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2mbc(b: CoefficientInput, a: CoefficientInput, wo: number, wt: readonly number[]): TransformedFilter<Complex>
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR lowpass to complex multiband.

## Details

- `iirlp2mbc(b, a, wo, wt)` maps the prototype to the complex multiband response of the paired edges (MATLAB `iirlp2mbc`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2mbc([1], [1, 0.5], 0.25, [0.2, 0.4]).b.length; // => 2
```

## See Also

[`iirlp2mb`](iirlp2mb.md) is the real form.
