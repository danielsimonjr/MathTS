# pdtrc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
pdtrc(k: number, m: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Poisson tail probability `P(X > k)` with mean `m` (`scipy.special.pdtrc` parity).

## Details

- Use `pdtrc(k - 1, m)` for at least `k` events when `k` is a positive integer. Direct tail evaluation avoids loss of precision when the lower-tail probability is near 1.

## Examples

### Basic Examples

```ts
pdtrc(2, 3); // => 0.5768099188731556
```

## See Also

[`pdtr`](pdtr.md).
