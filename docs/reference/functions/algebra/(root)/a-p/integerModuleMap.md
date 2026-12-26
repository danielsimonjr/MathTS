# integerModuleMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/integer-modules.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/integer-modules.ts)

**Surfaces:** package root

**Usage**

```ts
integerModuleMap(matrix: readonly (readonly (bigint | number)[])[], sourceRank?: number): IntegerModuleMap
```

<!-- END GENERATED -->

Find kernel and image bases and the cokernel of a homomorphism of free abelian groups.

## Details

Each row contains integers. The matrix acts on column vectors. Each basis is a list of vectors. The shape limit is 128 by 128. Supply the source rank for a zero-row matrix.

## Examples

### Basic Examples

```ts
const m = integerModuleMap([
  [2, 4],
  [1, 2],
]);
m.rank; // => 1
m.imageBasis; // => [[2n, 1n]]
m.kernelBasis.length; // => 1
```

### Properties and Relations

The cyclic factors of orders two and three combine into one invariant factor of order six.

```ts
integerModuleMap([
  [2, 0],
  [0, 3],
]).cokernel.torsion; // => [6n]
```

## See Also

[`abelianization`](abelianization.md) · [`chainHomology`](../../../topology/%28root%29/a-r/chainHomology.md)
