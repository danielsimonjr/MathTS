# continuedFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
continuedFraction(x: number, maxTerms = 20): number[]
```

**See Also:** [`combinationsGen`](combinationsGen.md) · [`discreteLog`](discreteLog.md) · [`eulerNumbers`](eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Compute the simple continued-fraction expansion of a finite real number.

## Details

- `continuedFraction(x, maxTerms)` returns `[a0, a1, ...]` with `a0 = floor(x)` and the reciprocal rule `r <- 1 / (r - floor(r))`.
- The default `maxTerms` is 20; an exactly zero fractional part ends the expansion.
- A remainder within `1e-10` relative of a nonzero integer is treated as that integer, which suppresses decimal rounding noise, so 3.245 expands as `[3, 4, 12, 4]`.
- A non-finite input throws `Error`.

## Examples

### Basic Examples

```ts
continuedFraction(3.245, 5); // => [3, 4, 12, 4]
continuedFraction(2); // => [2]
```

### Properties and Relations

```ts
continuedFraction(4 / 3); // => [1, 3]
continuedFraction(Math.PI, 5); // => [3, 7, 15, 1, 292]
```

### Applications

Reconstruct the familiar approximation `22/7` to `π` from its first two terms.

```ts
const terms = continuedFraction(Math.PI, 2);
terms; // => [3, 7]
fromContinuedFraction(terms).valueOf(); // => 3.142857142857143
```

## See Also

[`fromContinuedFraction`](../f-h/fromContinuedFraction.md) for reconstructing a value from partial quotients and [`rationalApproximation`](../r-t/rationalApproximation.md) for rational approximations.
