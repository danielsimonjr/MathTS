# realDigits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
realDigits(x: number | bigint | Fraction, base = 10, len?: number, startPos?: number): RealDigitsResult
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Extract the base-b digits and exponent of a real number, bigint, or fraction.

## Details

- `realDigits(x, base, len, startPos)` returns `{ digits, exponent }` with `|x| ≈ Σ digits[i] · base^(exponent-1-i)`.
- The base defaults to 10; `len` limits the number of digits and `startPos` makes the digit of `base^startPos` the first returned.
- A `Fraction` is expanded exactly, so repeating decimal expansions are generated to the requested length.
- `realDigits(0)` is `{ digits: [0], exponent: 0 }`; invalid lengths or a base below 2 throw `RangeError`.

## Examples

### Basic Examples

```ts
realDigits(123.45); // => {"digits":[1,2,3,4,5],"exponent":3}
realDigits(Math.PI, 10, 6); // => {"digits":[3,1,4,1,5,9],"exponent":1}
```

### Scope

```ts
realDigits(12.75, 2); // => {"digits":[1,1,0,0,1,1],"exponent":4}
realDigits(0); // => {"digits":[0],"exponent":0}
```

### Properties and Relations

```ts
realDigits(new Fraction(1n, 3n), 10, 5); // => {"digits":[3,3,3,3,3],"exponent":0}
```

## See Also

[`fromDigits`](../f-h/fromDigits.md) for reconstructing a value, [`numberDigit`](../m-o/numberDigit.md) for a single place, and [`mantissaExponent`](../m-o/mantissaExponent.md) for the normalized mantissa.
