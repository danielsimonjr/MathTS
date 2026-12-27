# Root

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/holonomic-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/holonomic-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
Root(poly: readonly number[] | string, index: number): AlgebraicRoot
```

**See Also:** [`DifferenceRoot`](../d/DifferenceRoot.md) · [`DifferentialRoot`](../d/DifferentialRoot.md)
<!-- END GENERATED -->

Canonical algebraic-number root object `Root(poly, index)`.

## Details

- Wolfram `Root[poly, k]`: the object carries the polynomial and the index of the root in the canonical order; the numeric `value` is the real root value when `isReal`.

## Examples

### Basic Examples

```ts
Root([0, -2, 0, 1], 2).value; // => 0
```

### Scope

```ts
Root([0, -2, 0, 1], 2).kind; // => "Root"
```

## See Also

[`DifferenceRoot`](../d/DifferenceRoot.md).
