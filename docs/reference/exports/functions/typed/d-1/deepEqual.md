# deepEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
deepEqual(...args: unknown[]): boolean
```

**See Also:** [`compareNatural`](../c-3/compareNatural.md) · [`compareText`](../c-3/compareText.md) · [`compareUnits`](../c-3/compareUnits.md) · [`equalScalar`](../e-1/equalScalar.md) · [`equalText`](../e-1/equalText.md) · [`unequal`](../u-v/unequal.md)
<!-- END GENERATED -->

Structural deep equality of two nested arrays.

## Details

- `a`, `b` — Nested arrays compared elementwise.

## Examples

### Basic Examples

```ts
deepEqual([1, 2], [1, 2]); // => true
deepEqual([1, 2], [1, 3]); // => false
```

## See Also

[`equalScalar`](../e-1/equalScalar.md) compares scalars, [`arrayEqual`](../a-1/arrayEqual.md) is the array-op twin.
