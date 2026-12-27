# nctdtridf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nctdtridf(p: number, nc: number, t: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the noncentral t CDF with respect to the degrees of freedom: solves `CDF(t; df, nc) = p` for `df` (`scipy.special.nctdtridf` parity).

## Details

- Keep the noncentrality and threshold fixed while varying the positive degrees of freedom. A solution can be nonunique. An equation without a positive solution gives NaN.

## Examples

### Basic Examples

```ts
nctdtridf(0.7, 1, 2); // => 1.8761261158952527
```

## See Also

[`nctdtrit`](nctdtrit.md) solves for the evaluation point, and [`nctdtrinc`](nctdtrinc.md) for the noncentrality.
