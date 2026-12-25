# iirls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/iir-optimization/lp-norm-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/iir-optimization/lp-norm-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
iirls(nb: number, na: number, f: SignalInput, h: unknown, w?: SignalInput): BaFilter
```

**See Also:** [`firlpnorm`](../f-2/firlpnorm.md) · [`iirgrpdelay`](iirgrpdelay.md) · [`iirlpnorm`](iirlpnorm.md) · [`iirlpnormc`](iirlpnormc.md)
<!-- END GENERATED -->

IIR design by iteratively reweighted least squares.

## Details

- `iirls(n, d, f, a, w?, opts?)` runs Gauss-Newton iterations on the weighted output error `Σ w |B/A - h|²` from the start of `invfreqz`, keeping the filter stable (MATLAB design method `'iirls'`).

## Examples

### Basic Examples

```ts
iirls(2, 2, [0, 0.4, 0.5, 1], [1, 1, 0, 0]).b.length; // => 3
```

## See Also

[`iirlpnorm`](../i-2/iirlpnorm.md) minimizes a norm instead of a squared error.
