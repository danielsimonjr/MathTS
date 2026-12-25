# zpkrateup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkrateup(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, n: number): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK transform by frequency-rate substitution.

## Details

- `zpkrateup(z, p, k, n)` raises the sampling rate of the prototype by the factor `n`, through the rate-up allpass, matching MATLAB `zpkrateup`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
const f = zpkrateup([], [-0.5], 1, 2);
f.p.length; // => 2
```

## See Also

[`iirrateup`](../i-2/iirrateup.md) is the transfer-function form.
