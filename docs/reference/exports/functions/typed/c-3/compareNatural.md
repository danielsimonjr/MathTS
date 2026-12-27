# compareNatural

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
compareNatural(...args: unknown[]): number
```

**See Also:** [`compareText`](compareText.md) · [`compareUnits`](compareUnits.md) · [`deepEqual`](../d-1/deepEqual.md) · [`equalScalar`](../e-1/equalScalar.md) · [`equalText`](../e-1/equalText.md) · [`unequal`](../u-v/unequal.md)
<!-- END GENERATED -->

Three-way natural comparison of scalar values, `-1`, `0`, or `1`.

## Details

- `a`, `b` — Values compared; numerics compare by magnitude, strings and typed values by their rules.

## Examples

### Basic Examples

```ts
compareNatural(1, 2); // => -1
compareNatural(2, 2); // => 0
```

## See Also

[`compareText`](compareText.md) and [`compareUnits`](compareUnits.md).
