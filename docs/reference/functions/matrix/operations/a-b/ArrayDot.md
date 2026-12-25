# ArrayDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArrayDot(a: PageArrayInput, b: PageArrayInput, depth?: number): unknown
```

**See Also:** [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Contract the last `depth` axes of one array with the first `depth` axes of another.

## Details

- `ArrayDot(a, b, depth?)` multiplies `a` and `b` over `depth` shared axes: the trailing axes of `a` pair with the leading axes of `b` in order, and the output shape is `a`'s leading shape followed by `b`'s trailing shape.
- `depth` defaults to `1`, so plain matrix multiplication is `ArrayDot(a, b)`; `depth = 0` gives the outer product; when no axis survives, a scalar number returns.
- Inputs are read as real arrays; zero entries of `a` are skipped in the inner loop. Contracted dimensions must agree, and `depth` cannot exceed either operand's rank.

## Options

- None; `depth` is a positional argument.

## Examples

### Basic Examples

```ts
ArrayDot(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ]
); // => [[19, 22], [43, 50]]
```

### Scope

```ts
ArrayDot(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  2
); // => 5
```

## See Also

[`tensorinv`](../t-u/tensorinv.md) and [`tensorsolve`](../t-u/tensorsolve.md) invert and solve linear systems over tensors, and [`dot`](../../../arithmetic/arith-dispatch/a-l/dot.md) in the `functions` package computes related products.
