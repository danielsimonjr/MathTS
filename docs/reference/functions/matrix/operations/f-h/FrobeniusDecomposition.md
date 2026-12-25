# FrobeniusDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/similarity-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/similarity-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
FrobeniusDecomposition(A: readonly (readonly number[])[]): FrobeniusDecompositionResult
FrobeniusDecomposition(A: ExactMatrixInput): FrobeniusDecompositionResult<ExactMatrixEntry>
```

**See Also:** [`FrobeniusReduce`](FrobeniusReduce.md) · [`JordanReduce`](../i-j/JordanReduce.md)
<!-- END GENERATED -->

Reduce a rational matrix to block diagonal companion (Frobenius) form.

## Details

- `FrobeniusDecomposition(A)` returns `{ S, F }` where `F` is block diagonal in companion (Frobenius) blocks pinned to the invariant factors of `A`, and `S` collects the cyclic subspace generators so `A·S = S·F`.
- The arithmetic runs on exact rationals, so integer or rational inputs are fine; integer entries give integer results when they are exact.
- The blocks follow the cyclic (rational canonical) decomposition: the minimal polynomial divides the characteristic one, and each block holds one invariant factor.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = FrobeniusDecomposition([
  [0, 1],
  [1, 1],
]);
r.F; // => [[0, 1], [1, 1]]
```

## See Also

[`FrobeniusReduce`](FrobeniusReduce.md) returns just the block form, and [`JordanReduce`](../i-j/JordanReduce.md) gives the tighter complex form.
