# functionPoles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/function-poles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/function-poles.ts)

**Surfaces:** functions export

**Usage**

```ts
functionPoles(expr: string, varName = 'x', options: FunctionPolesOptions = {}): FunctionPole[]
```

<!-- END GENERATED -->

The poles of a function of a complex variable.

## Details

- `functionPoles(expr, x, options?)` reports the poles as records `{ location, order, residue }` with exact locations; a finite `options.region` bounds the search.
- The rules cover rational functions, and the elementary functions of them.

## Examples

### Basic Examples

```ts
functionPoles('1/(z^2 + 1)', 'z').length; // => 2
```

## See Also

[`functionMeromorphic`](functionMeromorphic.md), [`ResidueSum`](../r/ResidueSum.md), [`contourIntegrate`](../c-2/contourIntegrate.md).
