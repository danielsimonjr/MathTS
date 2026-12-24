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

- A probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
pdtrik(0.5, 3); // => 2.3267370107668555
```

## See Also

[`pdtri`](pdtri.md).
