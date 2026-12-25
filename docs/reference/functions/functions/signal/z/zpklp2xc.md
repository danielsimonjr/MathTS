# zpklp2xc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2xc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: readonly number[], wt: readonly number[]): MappedZpk<Complex>
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK transform by a complex multipoint mapping.

## Details

- `zpklp2xc(z, p, k, wo, wt)` maps the pairs of source points `wo` to the pairs `wt` (the same even number of each), matching MATLAB `zpklp2xc`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2xc([], [-1], 1, [0.2, 0.6], [0.3, 0.7]).p.length; // => 1
```

## See Also

[`zpklp2xn`](zpklp2xn.md) is the real multipoint form.
