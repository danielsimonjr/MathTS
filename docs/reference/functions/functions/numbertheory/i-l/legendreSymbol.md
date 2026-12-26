# legendreSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/modular.ts)

**Surfaces:** functions export

**Usage**

```ts
legendreSymbol(a: number, p: number): -1 | 0 | 1
```

**See Also:** [`isCarmichael`](isCarmichael.md) · [`modPow`](../m-o/modPow.md) · [`prevPrime`](../p-q/prevPrime.md) · [`sqrtMod`](../r-t/sqrtMod.md)
<!-- END GENERATED -->

Evaluate the Legendre symbol (a/p) for an odd prime modulus.

## Details

- `legendreSymbol(a, p)` returns 0 when `p` divides `a`, 1 when `a` is a quadratic residue modulo `p`, and -1 otherwise.
- It uses Euler's criterion `a^((p-1)/2) mod p` with exact bigint modular exponentiation.
- `p` must be an odd prime; a composite or even modulus throws `RangeError`.

## Examples

### Basic Examples

```ts
legendreSymbol(2, 7); // => 1
legendreSymbol(3, 7); // => -1
```

### Properties and Relations

```ts
legendreSymbol(7, 7); // => 0
legendreSymbol(4, 7); // => 1
```

## See Also

[`kroneckerSymbol`](kroneckerSymbol.md) for arbitrary integer moduli, [`jacobiSymbol`](../../typed/j/jacobiSymbol.md) for odd composite moduli, and [`sqrtMod`](../r-t/sqrtMod.md) for a square root when the symbol is 1.
