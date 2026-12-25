# zpkftransf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkftransf(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, ftfNum: CoefficientInput, ftfDen: CoefficientInput): TransformedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK transform by any allpass mapping filter.

## Details

- `zpkftransf(z, p, k, ftfNum, ftfDen)` replaces `z^-1` by `ftfNum(z^-1) / ftfDen(z^-1)` in the prototype, matching MATLAB `zpkftransf`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpkftransf([], [-1], 1, [0.5], [0.5]).p; // => []
```

## See Also

[`zpklp2hp`](zpklp2hp.md) and the named conversions call the mappings for you.
