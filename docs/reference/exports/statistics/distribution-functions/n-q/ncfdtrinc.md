# ncfdtrinc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfdtrinc(dfn: number, dfd: number, p: number, f: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the noncentral F CDF with respect to the noncentrality: solves `CDF(x; dfn, dfd, nc) = p` for `nc` (`scipy.special.ncfdtrinc` parity).

## Details

- Both degrees of freedom and the observed ratio must be positive. Increasing the noncentrality decreases the CDF at fixed `f`, so a probability above the central F CDF gives NaN.

## Examples

### Basic Examples

```ts
ncfdtrinc(3, 10, 0.95, 3.708264819046852); // => 0
```

## See Also

[`ncfdtri`](ncfdtri.md).
