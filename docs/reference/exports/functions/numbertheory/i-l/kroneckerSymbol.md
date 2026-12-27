# kroneckerSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
kroneckerSymbol(a: number, n: number): number
```

**See Also:** [`combinationsGen`](../c-e/combinationsGen.md) · [`continuedFraction`](../c-e/continuedFraction.md) · [`discreteLog`](../c-e/discreteLog.md) · [`eulerNumbers`](../c-e/eulerNumbers.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Evaluate the Kronecker symbol (a|n), extending the Jacobi symbol to every integer n.

## Details

- `kroneckerSymbol(a, n)` returns -1, 0, or 1 and agrees with the Legendre and Jacobi symbols for their defined inputs.
- `(a|0)` is 1 when `|a| = 1` and 0 otherwise; a negative `n` contributes `(a|-1)`, which is -1 exactly when `a < 0`.
- Factors of 2 use `(a|2)`, which is 0 for even `a`, and the remaining odd part uses Jacobi reciprocity.

## Examples

### Basic Examples

```ts
kroneckerSymbol(2, 3); // => -1
kroneckerSymbol(2, 7); // => 1
```

### Scope

```ts
kroneckerSymbol(3, 5); // => -1
kroneckerSymbol(-1, -1); // => -1
```

## See Also

[`legendreSymbol`](legendreSymbol.md) for prime moduli, [`jacobiSymbol`](../../typed/j/jacobiSymbol.md) for positive odd moduli, and [`sqrtMod`](../r-t/sqrtMod.md) for square roots modulo a prime.
