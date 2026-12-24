# ncfdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfdtri(dfn: number, dfd: number, nc: number, p: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the noncentral F CDF with respect to the evaluation point: solves `CDF(x; dfn, dfd, nc) = p` for `x` (`scipy.special.ncfdtri` parity).

## Details

- `nc = 0` reduces to the central F quantile.
- A probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
ncfdtri(3, 10, 0, 0.5676627969783062); // => 1
```

## See Also

[`fQuantile`](../f-k/fQuantile.md) is the central form.
