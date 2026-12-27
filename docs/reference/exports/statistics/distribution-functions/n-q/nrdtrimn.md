# nrdtrimn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nrdtrimn(p: number, std: number, x: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the normal CDF with respect to the mean: solves `Φ((x − μ)/σ) = p` for `μ` (`scipy.special.nrdtrimn` parity).

## Details

- Subtract `std` times the standard normal quantile at `p` from `x`. The probability must be strictly between 0 and 1 and the standard deviation finite and positive.

## Examples

### Basic Examples

```ts
nrdtrimn(0.5, 1, 0); // => 0
```

## See Also

[`nrdtrisd`](nrdtrisd.md) solves for the standard deviation, and [`normalQuantile`](../n-q/normalQuantile.md) for the evaluation point.
