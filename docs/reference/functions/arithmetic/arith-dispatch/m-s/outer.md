# outer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/matrix-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/matrix-operations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
outer(a: ArrayLike<number>, b: ArrayLike<number>, opts: { shape: '2d'; }): number[][]
outer(a: ArrayLike<number>, b: ArrayLike<number>, opts?: { shape?: 'flat'; }): Float64Array
```

**See Also:** [`matmul`](matmul.md) · [`transpose`](../t-v/transpose.md)
<!-- END GENERATED -->

Outer product of two vectors.

## Details

- `outer(a, b)` returns a row-major `Float64Array` of length `a.length * b.length` by default.
- `{ shape: '2d' }` returns a `number[][]` matrix of shape `[a.length, b.length]`.

## Examples

### Basic Examples

```ts
Array.from(outer([1, 2], [3, 4])); // => [3, 4, 6, 8]
```

### Scope

```ts
outer([1, 2], [3, 4], { shape: '2d' }); // => [[3, 4], [6, 8]]
```

### Properties and Relations

```ts
outer([1, 2], [1, 0], { shape: '2d' }); // => [[1, 0], [2, 0]]
```

## See Also

[`dot`](../a-l/dot.md), [`multiply`](multiply.md), [`matmul`](matmul.md), and [`kron`](../../../functions/factories/i-l/kron.md).
