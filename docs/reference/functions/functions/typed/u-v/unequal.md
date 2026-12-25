# unequal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unequal(...args: unknown[]): boolean
```

**See Also:** [`compareNatural`](../c-3/compareNatural.md) · [`compareText`](../c-3/compareText.md) · [`compareUnits`](../c-3/compareUnits.md) · [`deepEqual`](../d-1/deepEqual.md) · [`equalScalar`](../e-1/equalScalar.md) · [`equalText`](../e-1/equalText.md)
<!-- END GENERATED -->

Scalar inequality of two values.

## Details

- `a`, `b` — Two values; `true` when they differ under the typed comparison.

## Examples

### Basic Examples

```ts
unequal(2, 3); // => true
unequal(2, 2); // => false
```

## See Also

[`equalScalar`](../e-1/equalScalar.md) is the positive form.
