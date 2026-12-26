# isBigNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/predicates/factory-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/predicates/factory-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isBigNumber(x: unknown): x is BigNumber & { toNumber(): number; }
```

**See Also:** [`isIndex`](isIndex.md) · [`isRange`](isRange.md) · [`isUnit`](isUnit.md)
<!-- END GENERATED -->

Test whether a value is a `BigNumber`.

## Details

- True when the value and its constructor prototype both carry `isBigNumber === true`, or when its constructor's `isDecimal` predicate accepts it.
- The instance flag alone is insufficient. This is a structural check and relies on the constructor supplying accurate type information.
- `number`, `bigint`, `Complex` and `Fraction` values return `false`.
- The stricter factory-substrate guard narrows the value to the `toNumber()`-carrying shape.

## Examples

### Basic Examples

```ts
isBigNumber(BigNumber.parse('1.5')); // => true
isBigNumber(1.5); // => false
isBigNumber({ isBigNumber: true }); // => false
```

### Scope

```ts
isBigNumber(BigNumber.parse('1.5')) && inexactNumberQ(BigNumber.parse('1.5')); // => true
isBigNumber('1.5'); // => false
```

## See Also

[`inexactNumberQ`](../../numeric/a-r/inexactNumberQ.md), [`precision`](../../numeric/a-r/precision.md), and [`digits`](../../numeric/a-r/digits.md).
