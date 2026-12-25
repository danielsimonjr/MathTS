# iirftransf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirftransf(b: RealVec, a: RealVec, ftfNum: RealVec, ftfDen: RealVec): { b: number[]; a: number[] }
iirftransf(b: CoefficientInput, a: CoefficientInput, ftfNum: CoefficientInput, ftfDen: CoefficientInput): { b: number[] | Complex[]; a: number[] | Complex[] }
iirftransf(b: CoefficientInput, a: CoefficientInput, ftfNum: CoefficientInput, ftfDen: CoefficientInput): { b: number[] | Complex[]; a: number[] | Complex[] }
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md) · [`iirlp2mb`](iirlp2mb.md)
<!-- END GENERATED -->

IIR transform by any allpass mapping filter.

## Details

- `iirftransf(b, a, ftfNum, ftfDen)` replaces `z^-1` by `ftfNum(z^-1) / ftfDen(z^-1)` in the prototype, matching MATLAB `iirftransf`; the `allpasslp2*` and `allpassshift*` mappings build the mapping filter.
- The result is `{ b, a, allpassNum, allpassDen }` with `a[0] = 1`; the coefficients are real when all arguments are real.

## Examples

### Basic Examples

```ts
iirftransf([1], [1, 0.5], [0.5], [0.5]).b.length; // => 1
```

## See Also

[`iirlp2hp`](iirlp2hp.md) and the named conversions call the mappings for you.
