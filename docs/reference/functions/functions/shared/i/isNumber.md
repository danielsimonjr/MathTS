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

True when the value is a primitive `number`.

## Details

- The guard is `typeof x === 'number'`: it accepts `NaN`, `Infinity` and `-0`, and rejects numeric strings, booleans and the boxed numeric objects (`Complex`, `BigNumber`, `Fraction`).
- The guard is defined locally in `functions/src/shared/is.ts` on purpose. It runs inside hot numerical loops where V8 will not inline a cross-module re-export, and a consolidated shim measured about 40% slower on one such path, so the definition stays where it is.
- The guard narrows its input, so a `true` branch can use the value in arithmetic without a cast.

## Examples

### Basic Examples

```ts
isNumber(4); // => true
isNumber(NaN); // => true
isNumber('4'); // => false
isNumber(true); // => false
isNumber(new Complex(1, 0)); // => false
```

## See Also

[`isComplex`](isComplex.md) is the matching guard for the complex class.
