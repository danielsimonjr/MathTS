# formatResult

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/render/formatter.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/render/formatter.ts)

**Surfaces:** package root

**Usage**

```ts
formatResult(value: unknown): string
```

<!-- END GENERATED -->

Convert a cell result to text for the terminal.

## Details

- `formatResult(value)` returns the text form that `mtsw` prints for one result. It never throws: it is called inside the executor's continue-on-error loop.
- A string returns itself; a number or boolean its `String` form; a `Symbol` its `toString` form; a function the text `(function)`; and `null` with `undefined` the text `(no result)`.
- A `BigInt` prints as the digits with an `n` suffix, including inside JSON. A core `Fraction` prints as the ratio (`1/3`), and a class instance with a meaningful `toString` (a `Complex`, a matrix) prints through it. A circular reference renders as `[Circular]`, and a value that survives no conversion prints as `[unserializable]`.
- Arrays and plain objects print as JSON.

## Examples

### Basic Examples

```ts
formatResult(42); // => '42'
formatResult(true); // => 'true'
formatResult(null); // => '(no result)'
formatResult([1, 2]); // => '[1,2]'
```

### Scope

A BigInt and the core numeric types:

```ts
formatResult(9007199254740993n); // => '9007199254740993n'
formatResult(new Complex(1, 2)); // => '1 + 2i'
formatResult(new Fraction(1, 3)); // => '1/3'
```

### Possible Issues

A shared object prints at each occurrence. A cycle uses a marker at the recursive reference.

```ts
const item = { value: 2 };
formatResult([item, item]); // => '[{"value":2},{"value":2}]'
const cycle = [];
cycle.push(cycle);
formatResult(cycle); // => '["[Circular]"]'
```

## See Also

[`toTeX`](toTeX.md) renders a render document to LaTeX. [`mathMLToSVG`](mathMLToSVG.md) typesets a MathML fragment as SVG.
