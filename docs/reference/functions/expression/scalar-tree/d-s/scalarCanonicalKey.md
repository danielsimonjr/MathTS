# scalarCanonicalKey

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarCanonicalKey(node: ScalarNode): string
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

The stable structural key of a scalar tree: `JSON.stringify` of the canonical form with fixed key order.

## Details

- The key is written directly (no `JSON.stringify` of a built object): `{k:'n',v}`, `{k:'s',v}`, `{k:'c',f,a}`, `{k:'^',b,e}`, `{k:'+',a}`, `{k:'*',a}` and `{k:'b',f,a}` for an exact-arity operator. `-` and `/` appear through the canonical form only.
- Equal keys are the definition of structural equality: [`scalarEquals`](scalarEquals.md) is a key comparison, and [`enumerateScalars`](enumerateScalars.md) deduplicates by it.
- Number spellings use the same text the tree stores: `-0` stays `-0` and `Infinity`/`NaN` spell out, so no character JSON would escape appears except in a symbol name, which is JSON-escaped.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
scalarCanonicalKey(b.op('^', [b.number(2), b.number(3)]));
// => '{"k":"^","b":{"k":"n","v":"2"},"e":{"k":"n","v":"3"}}'
scalarCanonicalKey(b.number(-0)); // => '{"k":"n","v":"-0"}'
```

## See Also

[`scalarCanonical`](scalarCanonical.md) builds the form the key spells, [`scalarEquals`](scalarEquals.md) compares two keys, and [`enumerateScalars`](enumerateScalars.md) deduplicates by it.
