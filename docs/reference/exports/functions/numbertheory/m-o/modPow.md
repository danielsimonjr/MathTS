# modPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/modular.ts)

**Surfaces:** functions export

**Usage**

```ts
modPow(base: number, exp: number, mod_: number): number
modPow(base: bigint | number, exp: bigint | number, mod_: bigint | number): bigint
modPow(base: bigint | number, exp: bigint | number, mod_: bigint | number): bigint | number
```

**See Also:** [`isCarmichael`](../i-l/isCarmichael.md) · [`legendreSymbol`](../i-l/legendreSymbol.md) · [`prevPrime`](../p-q/prevPrime.md) · [`sqrtMod`](../r-t/sqrtMod.md)
<!-- END GENERATED -->

Compute a modular power by binary exponentiation, exactly on bigints.

## Details

- `modPow(base, exp, mod)` returns `base^exp mod mod` in `[0, mod)`.
- Three number arguments require safe integers and return a number; a bigint argument makes the result a bigint.
- A negative exponent or a zero modulus throws `RangeError`.

## Examples

### Basic Examples

```ts
modPow(2, 10, 1000); // => 24
modPow(3, 200, 50); // => 1
```

### Scope

```ts
modPow(2n, 10, 1000); // => 24n
modPow(3n, 200n, 50n); // => 1n
```

## See Also

[`discreteLog`](../c-e/discreteLog.md) for the inverse problem, [`multiplicativeOrder`](multiplicativeOrder.md) for the period of modular powers, and [`sqrtMod`](../r-t/sqrtMod.md) for modular roots.
