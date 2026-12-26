# MultipleZeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/multiple-zeta-polylog.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/multiple-zeta-polylog.ts)

**Surfaces:** functions export

**Usage**

```ts
MultipleZeta(s: readonly number[]): number
MultipleZeta(s: readonly (number | Complex)[]): number | Complex
MultipleZeta(s: readonly (number | Complex)[]): number | Complex
```

**See Also:** [`MultiplePolyLog`](MultiplePolyLog.md)
<!-- END GENERATED -->

Multiple zeta value `zeta(s1, ..., sk) = sum_{n1 > n2 > ... > nk > 0} prod_j nj^(-sj)`.

## Details

- Wolfram `MultipleZeta`. The series converges when `Re(s1 + ... + sj) > j` for every prefix `j`; outside that region the call gives NaN.

## Examples

### Basic Examples

```ts
MultipleZeta([2]); // => 1.6449340668482266
```

### Properties and Relations

```ts
MultipleZeta([2, 1]); // => 1.2020569031595945
```

## See Also

[`MultiplePolyLog`](MultiplePolyLog.md), [`hurwitzZeta`](../h-2/hurwitzZeta.md).
