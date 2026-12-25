# assocLaguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
assocLaguerre(x: number, n: number, k?: number): number
assocLaguerre(x: number | Float64Array<ArrayBufferLike>, n: number | Float64Array<ArrayBufferLike>, k?: number | Float64Array<...>): Float64Array
assocLaguerre(x: RealUfuncArg, n: RealUfuncArg, k?: RealUfuncArg): ...
```

**See Also:** [`assocLegendrePAll`](assocLegendrePAll.md) · [`evalChebyc`](../e/evalChebyc.md) · [`evalChebys`](../e/evalChebys.md) · [`evalGenlaguerre`](../e/evalGenlaguerre.md) · [`evalHermitenorm`](../e/evalHermitenorm.md) · [`evalShChebyt`](../e/evalShChebyt.md) · [`evalShChebyu`](../e/evalShChebyu.md) · [`evalShJacobi`](../e/evalShJacobi.md)
<!-- END GENERATED -->

Generalized Laguerre polynomial with the SciPy argument order `assoc_laguerre(x, n, k)`.

## Details

- The same polynomial as `evalGenlaguerre(n, k, x)`; only the argument order differs (`x` first, then degree, then power). Default `k = 0`.

## Examples

```ts
assocLaguerre(0.5, 2, 1); // => 1.625
```

## See Also

[`evalGenlaguerre`](../e/evalGenlaguerre.md).
