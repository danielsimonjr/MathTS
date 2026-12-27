# isNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/shared/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/shared/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isNumber(x: unknown): x is number
```

**See Also:** [`isComplex`](isComplex.md)
<!-- END GENERATED -->

Test whether a value is a primitive JavaScript number.

## Details

- The test uses `typeof x === 'number'`. It accepts `NaN`, infinities and signed zero. Numeric strings, booleans, boxed numbers and instances of `Complex`, `BigNumber` and `Fraction` fail the test.
- In TypeScript, a successful test narrows the value to `number`. Use `Number.isFinite` as well when a calculation needs finite inputs.

## Examples

### Basic Examples

```ts
isNumber(4); // => true
isNumber(NaN); // => true
isNumber('4'); // => false
isNumber(true); // => false
isNumber(new Complex(1, 0)); // => false
```

### Applications

Select finite measurements from mixed input without converting strings.

```ts
const samples = [3, '4', NaN, 5, Infinity];
samples.filter(isNumber).filter(Number.isFinite); // => [3, 5]
```

## See Also

[`isComplex`](isComplex.md) is the matching guard for the complex class.
