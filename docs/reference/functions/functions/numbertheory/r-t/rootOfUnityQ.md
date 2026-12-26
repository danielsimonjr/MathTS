# rootOfUnityQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
rootOfUnityQ(z: unknown, tol = 1e-12): boolean
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md)
<!-- END GENERATED -->

Test whether a number is a root of unity.

## Details

- `rootOfUnityQ(z)` is true when some positive power of `z` is 1.
- Real scalars are roots of unity only for `±1`; an `AlgebraicNumber` uses an exact minimal-polynomial test.
- A `Complex` input must have modulus within `tol` of 1 and an angle whose rational approximation has denominator at most 10,000, verified by a power check.

## Examples

### Basic Examples

```ts
rootOfUnityQ(1); // => true
rootOfUnityQ(new Complex(0, 1)); // => true
```

### Scope

```ts
rootOfUnityQ(-1); // => true
rootOfUnityQ(2); // => false
```

### Properties and Relations

```ts
rootOfUnityQ(algebraicNumber([1, 1, 1])); // => true
```

## See Also

[`numberFieldRootsOfUnity`](../m-o/numberFieldRootsOfUnity.md) for all roots in a field and [`algebraicUnitQ`](../a-b/algebraicUnitQ.md) for the norm `±1` condition.
