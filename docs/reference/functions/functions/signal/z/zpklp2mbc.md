# zpklp2mbc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2mbc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: readonly number[]): MappedZpk<Complex>
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK lowpass to complex multiband.

## Details

- `zpklp2mbc(z, p, k, wo, wt)` maps the prototype to the complex multiband of the pair edges (MATLAB `zpklp2mbc`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2mbc([], [-1], 1, 0.25, [0.2, 0.4]).p.length; // => 1
```

## See Also

[`zpklp2mb`](zpklp2mb.md) is the real form.
