# eulerNumbers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerNumbers(n: number): number[]
```

**See Also:** [`combinationsGen`](combinationsGen.md) · [`continuedFraction`](continuedFraction.md) · [`discreteLog`](discreteLog.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

List the Euler numbers E0 through En, the coefficients in the secant series.

## Details

- `eulerNumbers(n)` returns an array of length `n + 1` with `E0 = 1` and every odd-index Euler number equal to 0.
- Even indices follow `E_m = -Σ C(m, 2k) E_(2k)` with exact binomial coefficients.
- The argument must be a non-negative integer; an allocation guard applies, and from index 188 even entries are `NaN` because the exact values leave the number range.

## Examples

### Basic Examples

```ts
eulerNumbers(6); // => [1, 0, -1, 0, 5, 0, -61]
eulerNumbers(0); // => [1]
```

### Properties and Relations

```ts
eulerNumbers(1); // => [1, 0]
eulerNumbers(10); // => [1, 0, -1, 0, 5, 0, -61, 0, 1385, 0, -50521]
```

## See Also

[`eulerianNumber`](eulerianNumber.md) for a different Euler-named sequence and [`stirlingS1`](../r-t/stirlingS1.md) for another triangle of integer coefficients.
