# typeOf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
typeOf(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
typeOf(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Name the type of a value.

## Details

- Returns one of `'number'`, `'BigNumber'`, `'Fraction'`, `'Complex'`, `'Unit'`, `'string'`, `'boolean'`, `'null'`, `'undefined'`, `'function'`, `'Array'`, `'Object'`, and the matrix names for the containers.
- The names come from the same registry the typed dispatch reads, so a `typeOf` result names exactly what a signature accepts.

## Examples

### Basic Examples

```ts
typeOf(3); // => "number"
typeOf('x'); // => "string"
typeOf(complex(1, 0)); // => "Complex"
```

## See Also

[`isMatrix`](../../matrix-functions/i-t/isMatrix.md) and the numeric guards narrow one type at a time, and [`getMatrixDataType`](../d-h/getMatrixDataType.md) names the entry type of a whole container.
