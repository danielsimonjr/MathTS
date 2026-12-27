# ivp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
ivp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](ive.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

The `n`-th derivative of the modified Bessel function `I_nu` with respect to `z`.

## Details

- Uses the DLMF 10.29.5 binomial sum of `I` at orders `nu - n, ..., nu + n`.
- `n = 0` gives `I_nu(z)` itself; `n` must be an integer from 0 to 500. The default is `n = 1`.
- Real `z` gives a `number`, complex `z` a `Complex`.

## Examples

### Basic Examples

```ts
ivp(0, 1); // => 0.565159103992485
```

## See Also

[`jvp`](../j/jvp.md), [`kvp`](../k-2/kvp.md).
