# ncfdtridfd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfdtridfd(dfn: number, p: number, nc: number, f: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the noncentral F CDF with respect to the second degrees of freedom: solves `CDF(x; dfn, dfd, nc) = p` for `dfd` (`scipy.special.ncfdtridfd` parity).

## Details

- Keep the numerator degrees of freedom, noncentrality and observed ratio fixed. The CDF can be nonmonotone in the denominator degrees of freedom, so the returned root may be one of several.

## Examples

### Basic Examples

```ts
ncfdtridfd(3, 0.95, 0, 3.708264819046852); // => 10
```

## See Also

[`ncfdtridfn`](ncfdtridfn.md) solves for the first degrees of freedom.
