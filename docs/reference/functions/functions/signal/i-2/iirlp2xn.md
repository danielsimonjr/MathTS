# iirlp2xn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2xn(b: RealVec, a: RealVec, wo: readonly number[], wt: readonly number[], pass?: MappingBand): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR transform by a real multipoint mapping.

## Details

- `iirlp2xn(b, a, wo, wt, pass?)` maps the points `wo` to the points `wt` element by element, with the `pass` band choice of MATLAB `iirlp2xn`.
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2xn([1], [1, 0.5], [0.5], [0.5]).b.length; // => 2
```

## See Also

[`iirlp2xc`](iirlp2xc.md) is the complex multipoint form.
