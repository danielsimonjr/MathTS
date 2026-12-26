# primitiveRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
primitiveRoot(n: number): number
```

**See Also:** [`combinationsGen`](../c-e/combinationsGen.md) · [`continuedFraction`](../c-e/continuedFraction.md) · [`discreteLog`](../c-e/discreteLog.md) · [`eulerNumbers`](../c-e/eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](permutationsGen.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Find the smallest primitive root modulo n, when one exists.

## Details

- `primitiveRoot(n)` returns the smallest `g` whose powers generate every unit modulo `n`, that is, whose order is `φ(n)`.
- Primitive roots exist only for `n = 1, 2, 4, p^k`, or `2p^k` with odd prime `p`; other `n` throws `Error`.
- The search tests `g^((φ(n))/q) !== 1` for every prime factor `q` of `φ(n)`; `n = 2` gives 1 and `n = 4` gives 3.

## Examples

### Basic Examples

```ts
primitiveRoot(7); // => 3
primitiveRoot(9); // => 2
```

### Properties and Relations

```ts
primitiveRoot(2); // => 1
primitiveRoot(25); // => 2
```

## See Also

[`multiplicativeOrder`](../m-o/multiplicativeOrder.md) for the order test, [`eulerPhi`](../../typed/e-1/eulerPhi.md) for the size of the unit group, and [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md) for testing a supplied candidate.
