# scalarCanonical

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarCanonical(node: ScalarNode): ScalarNode
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Canonical form of a scalar tree: only `+`, `*` and `^` remain.

## Details

- `-` becomes a `+` with negative literal parts, `/` becomes a `*` with `^-1` factors, and an n-ary `+`/`*`/`^` folds its nested same-operator chains. The result is idempotent: canonicalizing it again returns a deeply equal tree. The input is never mutated.
- An operator with an exact arity keeps its name, and arguments that commute (for example `max(a, b)`), or the leading arguments a spec marks commutative, are sorted by key.
- The folding is structural only: `2^3` is not folded to `8`, and a number literal is not merged into an exponent. Equal keys are the definition of structural equality, so [`scalarEquals`](scalarEquals.md) is this function's comparison.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
scalarCanonicalKey(scalarCanonical(b.op('-', [b.symbol('a'), b.number(2)])));
// => '{"k":"+","a":[{"k":"n","v":"-2"},{"k":"s","v":"a"}]}'
scalarCanonicalKey(scalarCanonical(b.op('/', [b.symbol('q'), b.symbol('r')])));
// => '{"k":"*","a":[{"k":"^","b":{"k":"s","v":"r"},"e":{"k":"n","v":"-1"}},{"k":"s","v":"q"}]}'
scalarCanonicalKey(scalarCanonical(b.op('-', [b.symbol('a'), b.symbol('a')])));
// => '{"k":"+","a":[{"k":"*","a":[{"k":"n","v":"-1"},{"k":"s","v":"a"}]},{"k":"s","v":"a"}]}'
```

## See Also

[`scalarCanonicalKey`](scalarCanonicalKey.md) is the stable text of the canonical form, [`scalarEquals`](scalarEquals.md) compares two canonical forms, and [`mapScalar`](mapScalar.md) rebuilds a tree before canonicalizing it.
