# isLinearOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/linear-operator.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/linear-operator.ts)

**Surfaces:** functions export

**Usage**

```ts
isLinearOperator(value: unknown): value is LinearOperator
```

**See Also:** [`aslinearoperator`](../a-b/aslinearoperator.md)
<!-- END GENERATED -->

Test whether a value carries the `LinearOperator` brand.

## Details

- `isLinearOperator(value)` returns `true` for objects created by the `LinearOperator` class (a `matvec` plus brand marker), `false` for plain matrices and callback objects.

## Options

- None.

## Examples

### Basic Examples

```ts
isLinearOperator(
  aslinearoperator([
    [2, 0],
    [0, 3],
  ])
); // => true
```

## See Also

[`aslinearoperator`](../a-b/aslinearoperator.md) builds the branded object.
