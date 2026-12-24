# lll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/integer-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/integer-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
lll(basis: ReadonlyArray<readonly number[]>, delta = 0.75): number[][]
```

**See Also:** [`hermiteNormalForm`](../f-h/hermiteNormalForm.md) · [`smithNormalForm`](../r-t/smithNormalForm.md)
<!-- END GENERATED -->

Reduce a lattice basis with the Lenstra–Lenstra–Lovász algorithm.

## Details

- `lll(basis)` takes the lattice basis as row vectors and returns a reduced basis of the same lattice.
- The Lovász parameter `delta` defaults to 0.75 and must lie in `(0.25, 1)`; Gram–Schmidt coefficients are recomputed after each basis change.
- All rows must have the same length, and an empty basis returns an empty list.

## Examples

### Basic Examples

```ts
lll([
  [1, 1],
  [1, -1],
]); // => [[1, 1], [1, -1]]
lll([
  [1, 0],
  [0, 1],
]); // => [[1, 0], [0, 1]]
```

### Scope

```ts
lll(
  [
    [1, 2],
    [3, 4],
  ],
  0.9
); // => [[1, 0], [0, 2]]
```

## See Also

[`hermiteNormalForm`](../f-h/hermiteNormalForm.md) and [`smithNormalForm`](../r-t/smithNormalForm.md) for exact integer normal forms.
