# vectorize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/worksheet/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/worksheet/operators.ts)

**Surfaces:** package root

**Usage**

```ts
vectorize<T, R>(fn: (...items: T[]) => R): (...args: unknown[]) => unknown
```

<!-- END GENERATED -->

Turn a function of single values into one that also takes arrays.

## Details

- The returned function applies `fn` element-wise. Arrays given together are walked together: `hypot([3, 5], [4, 12])` pairs `3` with `4` and `5` with `12`. A single value goes with every element (`hypot([3, 0], 4)`).
- Arrays given together must agree in length (`RangeError` for two arrays of different lengths); a non-array argument is one value for every element, and when no argument is an array the single scalar result returns, not a one-element array.
- `vectorize` throws `TypeError` when its argument is no function, before any call.

## Examples

### Basic Examples

```ts
const hypot2 = vectorize((a, b) => Math.hypot(a, b));
hypot2([3, 5], [4, 12]); // => [5, 13]
hypot2([3, 0], 4); // => [5, 4]
```

## See Also

[`isWorksheetNode`](../../node/e-w/isWorksheetNode.md) recognizes the worksheet constructs the operators of the same module carry.
