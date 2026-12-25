# zpklp2xn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2xn(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: readonly number[], wt: readonly number[], pass?: MappingBand): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK transform by a real multipoint mapping.

## Details

- `zpklp2xn(z, p, k, wo, wt, pass?)` maps the points `wo` to the points `wt` element by element, with the `pass` band choice of MATLAB `zpklp2xn`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2xn([], [-1], 1, [0.5], [0.5]).p.length; // => 1
```

## See Also

[`zpklp2xc`](zpklp2xc.md) is the complex multipoint form.
