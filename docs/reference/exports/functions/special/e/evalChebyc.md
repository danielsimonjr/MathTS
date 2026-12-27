# evalChebyc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalChebyc(n: number, x: number): number
evalChebyc(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalChebyc(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Values of the rescaled Chebyshev polynomial `C_n(x) = 2 T_n(x/2)`.

## Details

- `scipy.special.eval_chebyc`. Accepts numbers, `number[]` and `Float64Array`; a non-integer degree uses the hypergeometric form.

## Examples

### Basic Examples

```ts
evalChebyc(3, 5); // => 110
```

## See Also

[`chebyc`](../c/chebyc.md).
