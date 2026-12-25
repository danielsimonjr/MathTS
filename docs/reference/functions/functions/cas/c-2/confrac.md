# confrac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/function-continued-fraction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/function-continued-fraction.ts)

**Surfaces:** functions export

**Usage**

```ts
confrac(expr: SymInput, options: ConfracOptions = {}): ConfracResult
```

<!-- END GENERATED -->

The continued fraction of a number.

## Details

- `confrac(x, maxTerms?)` expands a finite number into the partial quotients of its continued fraction, and returns a record with `numerators`, `denominators`, the flag `exact`, and the last `convergent`.

## Examples

### Basic Examples

```ts
confrac(Math.PI, 4).denominators; // => ['3', '7', '15', '1', '292', '1', '1', '1', '2', '1']
```

## See Also

[`Convergents`](../c-1/Convergents.md), [`ContinuedFractionK`](../c-1/ContinuedFractionK.md), [`FindSequenceFunction`](../f-1/FindSequenceFunction.md).
