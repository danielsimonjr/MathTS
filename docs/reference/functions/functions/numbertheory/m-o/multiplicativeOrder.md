# multiplicativeOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
multiplicativeOrder(a: number, n: number): number
```

**See Also:** [`combinationsGen`](../c-e/combinationsGen.md) · [`continuedFraction`](../c-e/continuedFraction.md) · [`discreteLog`](../c-e/discreteLog.md) · [`eulerNumbers`](../c-e/eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Find the multiplicative order of an integer modulo n.

## Details

- `multiplicativeOrder(a, n)` returns the smallest `k > 0` with `a^k ≡ 1 (mod n)`, or -1 when `gcd(a, n) !== 1`.
- It starts from `φ(n)` and divides out every prime factor that preserves the congruence, using bigint modular powers.
- `a` must be an integer and `n` a positive integer; for `n = 1` the order is 1.

## Examples

### Basic Examples

```ts
multiplicativeOrder(2, 7); // => 3
multiplicativeOrder(2, 8); // => -1
```

### Properties and Relations

```ts
multiplicativeOrder(3, 7); // => 6
multiplicativeOrder(5, 1); // => 1
```

## See Also

[`primitiveRoot`](../p-q/primitiveRoot.md) for an element whose order is `φ(n)`, [`eulerPhi`](../../typed/e-1/eulerPhi.md) for that order bound, and [`modPow`](modPow.md) for modular exponentiation.
