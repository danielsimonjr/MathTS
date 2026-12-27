# jordanForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/decompositions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/decompositions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jordanForm(AInput: NativeMatrixInput<number[][]>): JordanResult
```

**See Also:** [`hessenbergForm`](../h-3/hessenbergForm.md) · [`polarDecomposition`](../p-1/polarDecomposition.md)
<!-- END GENERATED -->

Jordan normal form with the transformation matrix.

## Details

- `A` — Square matrix.
- Returns `{ J, P }` with `A = P * J * P^{-1}`; distinct real eigenvalues give a diagonal `J`, repeated eigenvalues form Jordan blocks, and only the real parts of complex eigenvalues are used.

## Examples

### Basic Examples

```ts
jordanForm([
  [2, 0],
  [0, 3],
]).J; // => [[2, 0], [0, 3]]
```

## See Also

[`polarDecomposition`](../p-1/polarDecomposition.md) factors differently.
