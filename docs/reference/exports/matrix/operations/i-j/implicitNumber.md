# implicitNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/entry-rule.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/entry-rule.ts)

**Surfaces:** package root

**Usage**

```ts
implicitNumber(value: unknown): number | undefined
```

**See Also:** [`isTypedScalar`](isTypedScalar.md)
<!-- END GENERATED -->

Read one matrix entry with the implicit to-number rule of mathjs.

## Details

- A number is returned as it is; a numeric string, a boolean and a bigint convert through `convertToNumber`; `null` and `undefined` (a sparse-array hole) become 0.
- Returns `undefined` when the rule has no conversion, so a caller can decide between throwing and keeping the typed value: a `BigNumber`, `Fraction` or `Complex` keeps its type in mathjs solvers.
- A string that is not a number throws `Error` `Cannot convert "..." to a number`.

## Examples

### Basic Examples

```ts
implicitNumber('2.5'); // => 2.5
implicitNumber(true); // => 1
implicitNumber(null); // => 0
implicitNumber(new Fraction(1, 2)); // => undefined
```

## See Also

[`isTypedScalar`](isTypedScalar.md), [`readRightHandSide`](../q-r/readRightHandSide.md), [`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md).
