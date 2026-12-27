# ncfdtridfn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfdtridfn(p: number, dfd: number, nc: number, f: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the noncentral F CDF with respect to the first degrees of freedom: solves `CDF(x; dfn, dfd, nc) = p` for `dfn` (`scipy.special.ncfdtridfn` parity).

## Details

- Supply `p` first, followed by the denominator degrees of freedom, noncentrality and observed ratio. The CDF need not be monotone in the numerator degrees of freedom, so the solution can be nonunique.

## Examples

### Basic Examples

```ts
ncfdtridfn(0.95, 10, 0, 3.708264819046852); // => 3
```

## See Also

[`ncfdtridfd`](ncfdtridfd.md).
