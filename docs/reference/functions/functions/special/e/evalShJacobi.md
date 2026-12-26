# evalShJacobi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalShJacobi(n: number, p: number, q: number, x: number): number
evalShJacobi(n: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>, q: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalShJacobi(n: RealUfuncArg, p: RealUfuncArg, q: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md)
<!-- END GENERATED -->

Shifted Jacobi polynomial on `[0, 1]`.

## Details

- `G_n^(p,q)(x) = P_n^(p-q, q-1)(2x - 1) / binom(2n + p - 1, n)` (`scipy.special.eval_sh_jacobi(n, p, q, x)`); monic for an integer `n`.

## Examples

### Basic Examples

```ts
evalShJacobi(1, 3, 2, 0.5); // => 0
```

## See Also

[`shJacobi`](../s-1/shJacobi.md).
