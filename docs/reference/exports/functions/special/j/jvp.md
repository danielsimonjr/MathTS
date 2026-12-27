# jvp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
jvp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](jve.md)
<!-- END GENERATED -->

The `n`-th derivative of the Bessel function `J_nu` with respect to `z`.

## Details

- Uses the DLMF 10.6.7 binomial sum of `J` at orders `nu - n, nu - n + 2, ..., nu + n`, so accuracy degrades smoothly: about `n/4` digits are lost.
- `n = 0` gives `J_nu(z)` itself. `n` must be an integer from 0 to 500 or the call throws; the default is `n = 1`, the SciPy `jvp(v, z)` behaviour.
- Real `z` gives a `number`, complex `z` a `Complex`; arrays broadcast.

## Examples

### Basic Examples

```ts
jvp(0, 1); // => -0.44005058574493355
```

### Scope

```ts
jvp(0, 2, 2); // => 0.06447162473720106
```

## See Also

[`ivp`](../i-2/ivp.md), [`kvp`](../k-2/kvp.md), [`h2vp`](../h-1/h2vp.md).
