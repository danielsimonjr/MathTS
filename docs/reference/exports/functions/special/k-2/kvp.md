# kvp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
kvp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md)
<!-- END GENERATED -->

The `n`-th derivative of the modified Bessel function of the second kind `K_nu` with respect to `z`.

## Details

- Uses the DLMF 10.29.5 binomial sum of `K` at orders `nu - n, ..., nu + n`, evaluated with `|order|` because `K` is even in its order.
- `n = 0` gives `K_nu(z)` itself; `n` must be an integer from 0 to 500. Real negative `z` gives `NaN`.
- Real `z` gives a `number`, complex `z` a `Complex`.

## Examples

### Basic Examples

```ts
kvp(0, 1); // => -0.6019072301972346
kvp(1, 1); // => -1.0229316684379428
```

### Possible Issues

```ts
kvp(0, -1); // => NaN
```

## See Also

[`ivp`](../i-2/ivp.md), [`jvp`](../j/jvp.md).
