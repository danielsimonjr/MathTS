# buttap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
buttap(N: number): ZpkFilter
```

**See Also:** [`butter`](butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Analog Butterworth prototype.

## Details

- `buttap(N)` returns the zero-pole-gain prototype `{ z, p, k }` of the order-`N` analog Butterworth lowpass: all poles on the unit circle at the angles that the order gives, gain 1.
- `N` is a positive integer.

## Examples

### Basic Examples

```ts
const p = buttap(2);
p.p.length; // => 2
p.k; // => 1
```

## See Also

[`butter`](butter.md) designs the digital filter, and [`lp2lpZpk`](../l/lp2lpZpk.md) moves the cutoff.
