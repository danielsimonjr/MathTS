# nbdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nbdtri(k: number, n: number, y: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the negative binomial CDF with respect to the success probability: solves `nbdtr(k, n, p) = y` for `p` (`scipy.special.nbdtri` parity).

## Details

- The failure cutoff `k` is rounded down. The target probability `y` must lie in `[0, 1]` and the required number of successes `n` must be positive. Invalid values give NaN.

## Examples

### Basic Examples

```ts
nbdtri(2, 3, 0.6875); // => 0.6028656996312076
```

## See Also

[`nbdtr`](nbdtr.md).
