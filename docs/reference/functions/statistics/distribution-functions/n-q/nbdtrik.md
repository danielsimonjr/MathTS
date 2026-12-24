# nbdtrik

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/noncentral-discrete-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/noncentral-discrete-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
nbdtrik(y: number, n: number, p: number): number
```

**See Also:** [`nbdtrc`](nbdtrc.md) · [`nbdtri`](nbdtri.md) · [`nbdtrin`](nbdtrin.md) · [`ncfdtri`](ncfdtri.md) · [`ncfdtridfd`](ncfdtridfd.md) · [`ncfdtridfn`](ncfdtridfn.md) · [`ncfdtrinc`](ncfdtrinc.md) · [`nctdtridf`](nctdtridf.md)
<!-- END GENERATED -->

Inverse of the negative binomial CDF with respect to a continuous failure count: solves the tail identity `I_{1−p}(k + 1, n) = y` for `k` (`scipy.special.nbdtrik` parity).

## Details

- Solves from the tail identity `I_{1−p}(k + 1, n) = y`.
- No solution gives NaN.

## Examples

### Basic Examples

```ts
nbdtrik(0.6875, 3, 0.5); // => 3.2367704486594704
```

## See Also

[`nbdtr`](nbdtr.md) and [`nbdtrin`](nbdtrin.md).
