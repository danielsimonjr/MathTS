# smithNormalForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/integer-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/integer-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
smithNormalForm(A: ReadonlyArray<readonly (number | bigint)[]>): { D: bigint[][]; invariants: bigint[]; }
```

**See Also:** [`hermiteNormalForm`](../f-h/hermiteNormalForm.md) · [`lll`](../i-l/lll.md)
<!-- END GENERATED -->

Reduce an integer matrix to diagonal Smith normal form and list its invariant factors.

## Details

- `smithNormalForm(A)` returns `{ D, invariants }`, where `D` is diagonal with `d1 | d2 | ...` and zeros allowed as padding.
- The diagonal entries in `invariants` are the nonzero invariant factors; the form is equivalent to `A` under unimodular row and column operations.
- Number and bigint entries are accepted and the results are bigint matrices.

## Examples

### Basic Examples

```ts
smithNormalForm([
  [2, 0],
  [0, 4],
]); // => {"D":[[2n,0n],[0n,4n]],"invariants":[2n,4n]}
smithNormalForm([
  [1, 0],
  [0, 1],
]); // => {"D":[[1n,0n],[0n,1n]],"invariants":[1n,1n]}
```

### Properties and Relations

```ts
smithNormalForm([
  [2, 0],
  [0, 3],
]).invariants; // => [1n, 6n]
```

## See Also

[`hermiteNormalForm`](../f-h/hermiteNormalForm.md) for the row-only normal form and [`lll`](../i-l/lll.md) for lattice reduction.
