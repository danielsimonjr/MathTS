# symNthroot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symNthroot(x: SymInput, n: number): string
symNthroot(x: SymArrayInput, n: number): string[][]
symNthroot(x: SymInput | SymArrayInput, n: number): string | string[][]
```

**See Also:** [`symReshape`](symReshape.md) · [`symSort`](symSort.md) · [`symTranspose`](symTranspose.md) · [`symTril`](symTril.md) · [`symTriu`](symTriu.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

The real root of order n.

## Details

- `symNthroot(x, n)` computes the real root of order `n` (a nonzero integer) of a number, an exact expression, or each entry of a matrix; symbols stand for real numbers.
- A root of even order of a negative number throws a RangeError.

## Examples

### Basic Examples

```ts
symNthroot('54', 3); // => '3*2^(1/3)'
symNthroot('x^3', 3); // => 'x'
```

### Scope

```ts
symNthroot([['x^3'], ['8']], 2); // => [['sqrt(x^3)'], ['2*sqrt(2)']]
```

## See Also

[`sqrt`](../../../arithmetic/arith-dispatch/m-s/sqrt.md), [`symSqrtm`](symSqrtm.md), [`symNorm`](symNorm.md).
