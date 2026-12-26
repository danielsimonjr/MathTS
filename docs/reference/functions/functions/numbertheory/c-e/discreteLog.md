# discreteLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/extra.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteLog(g: number, h: number, p: number): number
```

**See Also:** [`combinationsGen`](combinationsGen.md) · [`continuedFraction`](continuedFraction.md) · [`eulerNumbers`](eulerNumbers.md) · [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) · [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) · [`permutationsGen`](../p-q/permutationsGen.md) · [`primitiveRoot`](../p-q/primitiveRoot.md) · [`stirlingS1`](../r-t/stirlingS1.md)
<!-- END GENERATED -->

Find the smallest non-negative discrete logarithm modulo p, or report that none exists.

## Details

- `discreteLog(g, h, p)` returns the smallest `x >= 0` with `g^x ≡ h (mod p)`, or -1 when no such exponent exists.
- It uses baby-step giant-step with bigint modular arithmetic; common factors of `g` and `p` are divided out first, so the base need not be coprime to the modulus.
- `g`, `h`, and `p` must be integers with `p >= 2`; `p` must be a safe integer, and very large reduced moduli can throw `RangeError`.

## Examples

### Basic Examples

```ts
discreteLog(2, 3, 5); // => 3
discreteLog(2, 3, 7); // => -1
```

### Properties and Relations

```ts
discreteLog(2, 1, 5); // => 0
discreteLog(2, 1491082, 2000006); // => 100000
```

## See Also

[`modPow`](../m-o/modPow.md) for the modular exponentiation, [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) for the order of the base, and [`primitiveRoot`](../p-q/primitiveRoot.md) for generators modulo p.
