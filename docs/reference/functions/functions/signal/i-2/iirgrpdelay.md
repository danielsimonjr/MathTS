# iirgrpdelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/iir-optimization/lp-norm-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/iir-optimization/lp-norm-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
iirgrpdelay(n: number, f: SignalInput, edges: SignalInput, a: SignalInput, w?: SignalInput, opts?: GroupDelayOptions): GroupDelayFilter
```

**See Also:** [`firlpnorm`](../f-2/firlpnorm.md) · [`iirlpnorm`](iirlpnorm.md) · [`iirlpnormc`](iirlpnormc.md) · [`iirls`](iirls.md)
<!-- END GENERATED -->

Allpass group-delay equalizer.

## Details

- `iirgrpdelay(n, f, edges, a, w?, opts?)` designs the even-order allpass whose group delay approximates the wanted `a` up to the constant `tau`, so a cascade of the result equalizes the group delay of another filter (take `a = max(gd) - gd` there), matching MATLAB `iirgrpdelay`.
- The result is `{ b, a, tau, error }`; `{ radius }` bounds the pole radius.

## Examples

### Basic Examples

```ts
const g = iirgrpdelay(2, [0, 0.4, 0.6, 1], [0.4, 0.6], [10, 10, 10, 10], [1, 1, 1, 1], {
  radius: 0.95,
});
g.tau / 10; // => -0.8
```

## See Also

[`iirlpnorm`](../i-2/iirlpnorm.md) fits magnitudes instead of delays.
