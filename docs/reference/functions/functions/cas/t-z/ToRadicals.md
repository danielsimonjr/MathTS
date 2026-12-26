# ToRadicals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/root-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/root-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
ToRadicals(input: AlgebraicRoot, options?: RadicalOptions): string
ToRadicals(input: string, variable?: string, options?: RadicalOptions): string[]
ToRadicals(input: AlgebraicRoot | string, variable?: string | RadicalOptions, options: RadicalOptions = {}): string | string[]
```

**See Also:** [`NRoots`](../n-o/NRoots.md) · [`NSolve`](../n-o/NSolve.md) · [`RootReduce`](../r/RootReduce.md) · [`Roots`](../r/Roots.md)
<!-- END GENERATED -->

Radical forms of polynomial roots (capitalized name).

## Details

- `ToRadicals(input, options?)` with a `Root` object gives its radical form, choosing the branch whose value matches; given a polynomial text it lists the distinct complex roots. Every polynomial that factors into parts of degree 4 or less, binomials `x^n - a` and polynomials in a power of the variable have a radical form here; other roots stay `Root(...)`.
- `options` carry `cubics` and `quartics` to force the cubic or quartic formulas.

## Examples

### Basic Examples

```ts
ToRadicals('x^3 - 2').length; // => 3
ToRadicals('x^3 - 2')[0]; // => '2^(1/3)'
```

### Properties and Relations

```ts
toRadicals('x^2 - 2'); // => ['-sqrt(2)', 'sqrt(2)']
```

## See Also

[`toRadicals`](toRadicals-2.md), [`Roots`](../r/Roots.md), [`RootReduce`](../r/RootReduce.md)
