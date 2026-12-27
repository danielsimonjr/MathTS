# evalGenlaguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalGenlaguerre(n: number, alpha: number, x: number): number
evalGenlaguerre(n: number | Float64Array<ArrayBufferLike>, alpha: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalGenlaguerre(n: RealUfuncArg, alpha: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Generalized Laguerre polynomial value `L_n^(alpha)(x)`.

## Details

- `scipy.special.eval_genlaguerre(n, alpha, x)`. A non-integer `n` gives the Laguerre function `binom(n+alpha, n) 1F1(-n; alpha+1; x)`.

## Examples

### Basic Examples

```ts
evalGenlaguerre(2, 1, 0.5); // => 1.625
```

## See Also

[`genlaguerre`](../f-g/genlaguerre.md), [`assocLaguerre`](../a/assocLaguerre.md).
