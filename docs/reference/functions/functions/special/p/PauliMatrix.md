# PauliMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/pauli-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/pauli-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
PauliMatrix(k: number): Complex[][]
```

<!-- END GENERATED -->

Pauli matrix `sigma_k` as a 2x2 matrix of `Complex` entries.

## Details

- `k = 1, 2, 3` gives the three Pauli matrices; other values throw.

## Examples

### Basic Examples

```ts
PauliMatrix(1)[0][1].re; // => 1
PauliMatrix(1)[0][0].re; // => 0
```

## See Also

[`trace`](../../factories/s-t/trace.md) · [`ctranspose`](../../factories/a-c/ctranspose.md)
