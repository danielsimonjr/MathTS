# MultiplePolyLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/multiple-zeta-polylog.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/multiple-zeta-polylog.ts)

**Surfaces:** functions export

**Usage**

```ts
MultiplePolyLog(s: readonly number[], z: readonly number[]): number
MultiplePolyLog(s: readonly (number | Complex)[], z: readonly (number | Complex)[]): number | Complex
MultiplePolyLog(s: readonly (number | Complex)[], z: readonly (number | Complex)[]): number | Complex
```

**See Also:** [`MultipleZeta`](MultipleZeta.md)
<!-- END GENERATED -->

Multiple polylogarithm `Li_{s1,...,sk}(z1,...,zk)`.

## Details

- The series `sum_{n1 > n2 > ... > nk > 0} prod_j z_j^nj / nj^sj`, converging when `|z1 ... zj| <= 1` for every prefix `j` (Wolfram `MultiplePolyLog`).
- The exponents `s` and the arguments `z` are equal-length arrays; a mixed real/complex point list gives a `Complex`.

## Examples

### Basic Examples

```ts
MultiplePolyLog([2], [0.5]); // => 0.5822405264650125
```

### Scope

```ts
MultiplePolyLog([1, 1], [0.5, 1]); // => 0.2402265069591007
```

## See Also

[`MultipleZeta`](MultipleZeta.md), [`polylog`](../p/polylog.md).
