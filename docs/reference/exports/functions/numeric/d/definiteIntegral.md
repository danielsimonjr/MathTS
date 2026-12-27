# definiteIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/definite-integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/definite-integral.ts)

**Surfaces:** functions export

**Usage**

```ts
definiteIntegral(f: (x: number) => number, a: number, b: number, options?: DefiniteIntegralOptions): number
definiteIntegral(f: (x: never) => unknown, a: NumericOrUnit, b: NumericOrUnit, options?: DefiniteIntegralOptions): NumericOrUnit
definiteIntegral(f: (x: never) => unknown, a: NumericOrUnit, b: NumericOrUnit, options: DefiniteIntegralOptions = {}): NumericOrUnit
```

<!-- END GENERATED -->

Definite integral of a scalar function by a selectable method.

## Details

- `definiteIntegral(f, a, b, options?)` integrates `f` from `a` to `b`; `options.method` picks the rule (the adaptive Gauss-Kronrod default, `'romberg'` and the other named rules), `options.tol` sets the tolerance and `options.intervals` the panel count.
- Infinite limits are supported where the selected rule allows them, and a non-converging integral throws a `RangeError` rather than returning a silent estimate.
- Unit-bearing limits call `f` with quantities, and the result carries `f`'s units times the limits'.

## Examples

### Basic Examples

The Gaussian half-line integral, `sqrt(pi)/2`:

```ts
definiteIntegral((x) => Math.exp(-x * x), 0, Infinity); // => 0.8862269254527553
```

Romberg refinement of `sin` over a half period:

```ts
definiteIntegral(Math.sin, 0, Math.PI, { method: 'romberg' }); // => 1.9999999999999996
```

## See Also

[`quadgk`](../q/quadgk.md) exposes the adaptive rule directly, [`romb`](../r-1/romb.md) integrates on samples, and [`integral`](../i/integral.md) dispatches the same computation.
