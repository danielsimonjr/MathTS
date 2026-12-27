# GeneralizedPolyLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/generalized-polylog.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/generalized-polylog.ts)

**Surfaces:** functions export

**Usage**

```ts
GeneralizedPolyLog(letters: readonly (number | Complex)[], z: number | Complex): number | Complex
```

<!-- END GENERATED -->

Goncharov's generalized polylogarithm `G(a1,...,an; z)`.

## Details

- The chain of functions `F_j' = F_{j+1} / (t - a_j)` with `F_{n+1} = 1` is continued by polynomial-in-log expansions at each letter `a_j`, started from the power series at `t = 0`.

## Examples

### Basic Examples

```ts
GeneralizedPolyLog([1], 0.5); // => -0.6931471805599453
```

## See Also

[`MultiplePolyLog`](../m-1/MultiplePolyLog.md).
