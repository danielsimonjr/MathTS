# nctdtrit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nctdtrit(df: number, nc: number, p: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrik`](nbdtrik.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md)
<!-- END GENERATED -->

Inverse of the noncentral t CDF with respect to the evaluation point: solves `CDF(t; df, nc) = p` for `t` (`scipy.special.nctdtrit` parity).

## Details

- The probability comes last, after the positive degrees of freedom and signed noncentrality. Probabilities 0 and 1 give negative and positive infinity respectively.

## Examples

### Basic Examples

```ts
nctdtrit(2, 1, 0.5); // => 1.142418071780239
```

## See Also

[`nctdtridf`](nctdtridf.md) and [`nctdtrinc`](nctdtrinc.md).
