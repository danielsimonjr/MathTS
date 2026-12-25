# scalarEquals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarEquals(a: ScalarNode, b: ScalarNode): boolean
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Structural equality of two scalar trees, through their canonical keys.

## Details

- The comparison is `scalarCanonicalKey(a) === scalarCanonicalKey(b)`: `-` and `/` read through the canonical form, and commutative parts of `+` and `*` compare unordered. `a·a` and `a^2` are equal; `a` and `b` are not.
- It is a plain key comparison: no numeric evaluation runs. Two numerically equal trees with different structure compare `false` unless the canonical form folds them together (a `+` with one addend does).

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
scalarEquals(b.op('*', [b.symbol('a'), b.symbol('a')]), b.op('^', [b.symbol('a'), b.number(2)]));
// => true
scalarEquals(b.symbol('a'), b.symbol('b')); // => false
```

## See Also

[`scalarCanonicalKey`](scalarCanonicalKey.md) is the value compared, and [`mapScalar`](mapScalar.md) is the rebuild a substitution check runs first.
