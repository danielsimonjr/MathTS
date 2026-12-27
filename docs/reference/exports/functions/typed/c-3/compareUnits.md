# compareUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
compareUnits(...args: unknown[]): number
```

**See Also:** [`compareNatural`](compareNatural.md) · [`compareText`](compareText.md) · [`deepEqual`](../d-1/deepEqual.md) · [`equalScalar`](../e-1/equalScalar.md) · [`equalText`](../e-1/equalText.md) · [`unequal`](../u-v/unequal.md)
<!-- END GENERATED -->

Three-way comparison of compatible unit values.

## Details

- `a`, `b` — `Unit` values in compatible dimensions.

## Examples

### Basic Examples

```ts
compareUnits(to(2, 'm'), to(3, 'm')); // => -1
```

## See Also

[`compareNatural`](compareNatural.md).
