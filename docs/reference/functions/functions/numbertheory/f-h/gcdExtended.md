# gcdExtended

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
gcdExtended(a: number, b: number): GcdExtendedResult<number>
gcdExtended(a: bigint, b: bigint): GcdExtendedResult<bigint>
gcdExtended(a: number | bigint, b: number | bigint): GcdExtendedResult<number> | GcdExtendedResult<bigint>
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](factorIntegerPower.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Compute the gcd of two integers together with Bézout coefficients.

## Details

- `gcdExtended(a, b)` returns `{ gcd, u, v }` with `a·u + b·v = gcd` and `gcd >= 0`.
- The extended Euclidean algorithm works on numbers or bigints; the two arguments must have the same type.
- `gcdExtended(0, 0)` returns `{ gcd: 0, u: 0, v: 0 }`; non-safe number inputs throw `RangeError`.

## Examples

### Basic Examples

```ts
gcdExtended(12, 18); // => {"gcd":6,"u":-1,"v":1}
gcdExtended(240, 46); // => {"gcd":2,"u":-9,"v":47}
```

### Scope

```ts
gcdExtended(0, 0); // => {"gcd":0,"u":0,"v":0}
gcdExtended(12n, 18n); // => {"gcd":6n,"u":-1n,"v":1n}
```

## See Also

[`linearDiophantine`](../i-l/linearDiophantine.md), which builds on the Bézout coefficients, [`coprimeQ`](../c-e/coprimeQ.md) for a gcd-1 test, and [`quotientRemainder`](../p-q/quotientRemainder.md) for the division step.
