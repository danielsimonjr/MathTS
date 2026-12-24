# pdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
pdtri(k: number, y: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the Poisson CDF with respect to the mean: solves `P(X ≤ k) = p` for `m` (`scipy.special.pdtri` parity).

## Details

- A probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
pdtri(2, 0.5); // => 2.6740603137235626
```

## See Also

[`pdtrik`](pdtrik.md).
