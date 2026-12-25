# dht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
dht(x: unknown, opts?: DhtOptions): number[]
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`digitrevorder`](digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Discrete Hartley Transform.

## Details

- `dht(x, opts?)` computes `H[k] = Σ x[j] · cas(2πjk / n)` with `cas(θ) = cos(θ) + sin(θ)`, in O(n log n).
- Options: `n` (transform length, zero-padded or cropped) and `norm`: `'backward'` (default, unscaled), `'ortho'` (scaled by `1 / √n`) or `'forward'` (scaled by `1 / n`).
- The input is a real 1-D signal.

## Examples

### Basic Examples

```ts
dht([1, 2, 3, 4]); // => [10, -4, -2, 0]
```

### Scope

```ts
dht([1, 2, 3, 4], { norm: 'ortho' }); // => [5, -2, -1, 0]
```

## See Also

[`idht`](../i-1/idht.md) inverts it, and [`fht`](../f-1/fht.md) is the logarithmic Hankel transform.
