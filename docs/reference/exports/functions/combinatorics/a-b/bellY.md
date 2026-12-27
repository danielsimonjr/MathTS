# bellY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bellY(n: number, k: number, x: readonly bigint[]): bigint
bellY(n: number, k: number, x: readonly number[]): number
bellY(n: number, x: readonly bigint[]): bigint
bellY(n: number, x: readonly number[]): number
bellY(n: number, kOrX: number | readonly number[] | readonly bigint[], x?: readonly number[] | readonly bigint[]): number | bigint
```

**See Also:** [`cycleIndexPolynomial`](../c-e/cycleIndexPolynomial.md) · [`deBruijnSequence`](../c-e/deBruijnSequence.md) · [`finiteAbelianGroupCount`](../f-g/finiteAbelianGroupCount.md) · [`finiteGroupCount`](../f-g/finiteGroupCount.md) · [`groupings`](../f-g/groupings.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Evaluate complete or partial exponential Bell polynomials.

## Details

- `bellY(n, k, x)` is the partial Bell polynomial `B_{n,k}(x1, ...)`; `bellY(n, x)` is the complete polynomial `B_n(x1, ..., xn)`.
- With an all-ones vector it gives `stirlingS2(n, k)` or `bellNumbers(n)`; with factorial arguments it gives `lahNumber(n, k)`.
- A number array gives a number and a bigint array gives an exact bigint; the arrays must not mix the two types. The partial form reads coefficients up to `x_n` for its intermediate orders, so pass the full vector when it is available.

## Examples

### Basic Examples

```ts
bellY(4, 2, [1, 1, 1]); // => 7
bellY(4, [1, 1, 1, 1]); // => 15
```

### Scope

```ts
bellY(3, 2, [1, 1, 1]); // => 3
bellY(4, 2, [1n, 1n, 1n, 1n]); // => 7n
bellY(4, [1n, 1n, 1n, 1n]); // => 15n
```

### Properties and Relations

```ts
bellY(4, 2, [1, 1, 1]) === stirlingS2(4, 2); // => true
```

## See Also

[`stirlingS2`](../../typed/s-2/stirlingS2.md), [`bellNumbers`](../../typed/b-1/bellNumbers.md), and [`lahNumber`](../../numbertheory/i-l/lahNumber.md) for the specialization identities.
