# iirlpnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/iir-optimization/lp-norm-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/iir-optimization/lp-norm-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlpnorm(n: number, d: number, f: SignalInput, edges: SignalInput, a: SignalInput, w?: SignalInput, opts?: IirLpNormOptions): LpNormFilter
```

**See Also:** [`firlpnorm`](../f-2/firlpnorm.md) · [`iirgrpdelay`](iirgrpdelay.md) · [`iirlpnormc`](iirlpnormc.md) · [`iirls`](iirls.md)
<!-- END GENERATED -->

IIR design in the least p-th norm.

## Details

- `iirlpnorm(n, d, f, edges, a, w?, opts?)` fits the magnitude of the `n / d` filter to the magnitudes at the frequencies inside the `edges` bands, in the least `p`-th norm (default 128), matching MATLAB `iirlpnorm`.
- Options: `p`, `density` (default 20), `radius` (default 0.999999) and `initial`.

## Examples

### Basic Examples

```ts
iirlpnorm(2, 2, [0, 0.4, 0.6, 1], [0.4, 0.6], [1, 1, 0, 0]).b.length; // => 3
```

## See Also

[`firlpnorm`](../f-2/firlpnorm.md) is the FIR form.
