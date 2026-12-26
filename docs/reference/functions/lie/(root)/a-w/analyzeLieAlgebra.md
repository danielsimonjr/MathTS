# analyzeLieAlgebra

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/matrices.ts)

**Surfaces:** package root

**Usage**

```ts
analyzeLieAlgebra(matrices: readonly LieMatrix[]): LieAnalysis
```

**See Also:** [`matrixLieBracket`](matrixLieBracket.md)
<!-- END GENERATED -->

Compute structure constants, the Killing form and the dimensions in the derived series.

## Details

Supply up to ten independent square bigint matrices whose rational span is closed under commutators. The derived series detects solvability. Nondegeneracy of the Killing form detects semisimplicity in characteristic zero.

## Examples

### Basic Examples

```ts
analyzeLieAlgebra([[[1n]]]).derivedDimensions; // => [1, 0]
```

### Properties and Relations

The traceless two-by-two matrices form a semisimple Lie algebra.

```ts
const e = [
  [0n, 1n],
  [0n, 0n],
];
const f = [
  [0n, 0n],
  [1n, 0n],
];
const h = [
  [1n, 0n],
  [0n, -1n],
];
analyzeLieAlgebra([e, f, h]).semisimple; // => true
```
