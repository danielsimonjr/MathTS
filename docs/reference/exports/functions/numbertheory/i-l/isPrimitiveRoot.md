# isPrimitiveRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isPrimitiveRoot(a: number | bigint, n: number | bigint): boolean
```

**See Also:** [`compositeQ`](../c-e/compositeQ.md) · [`coprimeQ`](../c-e/coprimeQ.md) · [`divisible`](../c-e/divisible.md) · [`divisorSum`](../c-e/divisorSum.md) · [`evenQ`](../c-e/evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](isElementOf.md)
<!-- END GENERATED -->

Test whether an integer is a primitive root modulo n.

## Details

- `isPrimitiveRoot(a, n)` is true when `gcd(a, n) = 1` and the multiplicative order of `a` modulo `n` is `eulerPhi(n)`.
- A true result requires the modulus to have a primitive root: `2`, `4`, `p^k`, or `2p^k` for an odd prime `p`.
- It accepts number and bigint arguments; `n < 2` throws `RangeError`.

## Examples

### Basic Examples

```ts
isPrimitiveRoot(3, 7); // => true
isPrimitiveRoot(2, 7); // => false
```

### Scope

```ts
isPrimitiveRoot(3, 8); // => false
isPrimitiveRoot(7n, 2147483647n); // => true
```

## See Also

[`primitiveRoot`](../p-q/primitiveRoot.md) for the smallest primitive root, [`multiplicativeOrder`](../m-o/multiplicativeOrder.md) for the order, and [`eulerPhi`](../../typed/e-1/eulerPhi.md) for the size of the unit group.
