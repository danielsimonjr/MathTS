# getMatrixDataType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
getMatrixDataType(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
getMatrixDataType(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](erf.md)
<!-- END GENERATED -->

Datatype of the entries of a matrix or array.

## Details

- Scans the container and returns the name every entry shares: `'number'` for plain numeric matrices, `'Complex'`, `'BigNumber'` or `'Fraction'` for the boxed numeric types, and `undefined` when the entries disagree.
- An empty matrix returns `undefined`.

## Examples

### Basic Examples

```ts
getMatrixDataType([
  [1, 2],
  [3, 4],
]); // => "number"
getMatrixDataType(matrix([[complex(1, 2)]])).toString?.(); // => "Complex"
```

## See Also

[`typeOf`](../s-t/typeOf.md) names the type of a single value, and [`matrix`](../m-r/matrix.md) builds a container of an explicit datatype.
