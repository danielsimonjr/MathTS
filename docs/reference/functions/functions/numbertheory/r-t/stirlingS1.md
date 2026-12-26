# stirlingS1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
stirlingS1(n: number, k: number): number
```

**See Also:** [`combinationsGen`](../c-e/combinationsGen.md) · [`continuedFraction`](../c-e/continuedFraction.md) · [`discreteLog`](../c-e/discreteLog.md) · [`eulerNumbers`](../c-e/eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md)
<!-- END GENERATED -->

Evaluate the signed Stirling number of the first kind s(n, k).

## Details

- `stirlingS1(n, k)` returns `s(n, k)`, whose sign records the parity of the cycles in the associated permutation counting identity.
- It uses `s(n, k) = s(n-1, k-1) - (n-1)s(n-1, k)` with `s(0, 0) = 1` and `s(n, 0) = 0` for `n > 0`.
- `n` and `k` must be non-negative integers; `k > n` gives 0, and an allocation guard limits very large triangles.

## Examples

### Basic Examples

```ts
stirlingS1(5, 2); // => -50
stirlingS1(4, 2); // => 11
```

### Properties and Relations

```ts
stirlingS1(0, 0); // => 1
stirlingS1(3, 5); // => 0
```

## See Also

[`stirlingS2`](../../typed/s-2/stirlingS2.md) for the unsigned companion counting set partitions, and `unsignedStirlingS1`, when present, for the absolute value.
