# sqrtMod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/modular.ts)

**Surfaces:** functions export

**Usage**

```ts
sqrtMod(a: number, p: number): number | null
```

**See Also:** [`isCarmichael`](../i-l/isCarmichael.md) · [`legendreSymbol`](../i-l/legendreSymbol.md) · [`modPow`](../m-o/modPow.md) · [`prevPrime`](../p-q/prevPrime.md)
<!-- END GENERATED -->

Find the smallest square root of a number modulo a prime.

## Details

- `sqrtMod(a, p)` returns the smallest `r` in `[0, p)` with `r^2 ≡ a (mod p)`, or `null` when `a` is a quadratic non-residue.
- It uses Tonelli–Shanks for odd primes and checks Euler's criterion first; `p = 2` returns `a mod 2`.
- `a = 0` gives 0; an odd composite or even modulus other than 2 throws `RangeError`.

## Examples

### Basic Examples

```ts
sqrtMod(2, 7); // => 3
sqrtMod(3, 7); // => null
```

### Properties and Relations

```ts
sqrtMod(10, 13); // => 6
sqrtMod(0, 13); // => 0
```

## See Also

[`legendreSymbol`](../i-l/legendreSymbol.md) for the residue test, [`kroneckerSymbol`](../i-l/kroneckerSymbol.md) for general moduli, and [`modPow`](../m-o/modPow.md) for modular exponentiation.
