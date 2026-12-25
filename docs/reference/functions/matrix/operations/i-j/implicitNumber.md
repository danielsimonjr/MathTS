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

The implicit to-number rule of mathjs for one matrix entry.

## Details

- `implicitNumber(value)` returns a `number` for every entry the matrix reader accepts: a number as it is, a numeric string, a boolean or a bigint by its conversion, and `null` or `undefined` (a hole of a sparse array) as `0`.
- A `BigNumber`, a `Fraction` or a `Complex` has no conversion here — mathjs computes with it in its own type — and the function returns `undefined` for that entry, so the caller decides to keep the typed path.
- A string that is not a number throws the `Cannot convert "..." to a number` error.

## Examples

### Basic Examples

```ts
implicitNumber('2.5'); // => 2.5
implicitNumber(null); // => 0
implicitNumber(true); // => 1
```

## See Also

[`isTypedScalar`](isTypedScalar.md) names the three types that keep their own typed path, and [`readRightHandSide`](../q-r/readRightHandSide.md) applies the rule to a whole right-hand side.
