# pdtrik

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
pdtrik(p: number, m: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the Poisson CDF with respect to a continuous event count: solves `P(X ≤ k) = p` for `k` (`scipy.special.pdtrik` parity).

## Details

- The solver extends the event count to a real variable. For a positive mean `m`, the result is zero when `p <= exp(-m)` and Infinity at `p = 1`.

## Examples

### Basic Examples

```ts
pdtrik(0.5, 3); // => 2.3267370107668555
```

## See Also

[`pdtri`](pdtri.md).
