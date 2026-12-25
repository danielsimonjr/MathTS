# clone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
clone(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
clone(...args: unknown[]): unknown
```

**See Also:** [`acoth`](acoth.md) · [`acsch`](acsch.md) · [`addScalar`](addScalar.md) · [`asech`](asech.md) · [`coth`](coth.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Deep-clone arrays, matrices and values.

## Details

- A scalar is returned as it is, a plain number identical to its input; a nested array is copied level by level, and a matrix, `Complex`, `Unit` or similar object gets a fresh instance with the same contents.
- The clone preserves the datatype of a matrix, so a clone of a `complex`-typed matrix stays `complex`-typed.

## Examples

### Basic Examples

```ts
clone(5); // => 5
clone([1, [2, 3]]); // => [1,[2,3]]
clone(complex(1, 2)).toString(); // => "1 + 2i"
```

## See Also

[`matrix`](../m-r/matrix.md) builds a new matrix from a value, and [`resize`](../m-r/resize.md) fits an existing one to a new shape.
