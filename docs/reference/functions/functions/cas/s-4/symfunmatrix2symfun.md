# symfunmatrix2symfun

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
symfunmatrix2symfun(f: SymMatrixFunction): SymFunction[][]
```

**See Also:** [`symfunmatrix`](../s-3/symfunmatrix.md) · [`symmatrix`](symmatrix-2.md) · [`symmatrix2sym`](symmatrix2sym.md)
<!-- END GENERATED -->

A matrix function as functions of the entries.

## Details

- `symfunmatrix2symfun(f)` rewrites the `SymMatrixFunction` as a matrix of `SymFunction`s, one per entry, each with all the entry names of the inputs as arguments, variable by variable and row by row.

## Examples

### Basic Examples

```ts
symfunmatrix2symfun(symfunmatrix(symmatrix('A', 2).det(), [symmatrix('A', 2)]))[0][0].call(
  1,
  2,
  3,
  4
).expr; // => '-2'
```

### See Also

`[symfunmatrix](../s-3/symfunmatrix.md)`, `[symmatrix2sym](symmatrix2sym.md)`, `[symfun](../s-3/symfun.md)`
