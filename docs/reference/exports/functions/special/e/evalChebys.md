# evalChebys

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalChebys(n: number, x: number): number
evalChebys(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalChebys(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Values of the rescaled Chebyshev polynomial `S_n(x) = U_n(x/2)`.

## Details

- `scipy.special.eval_chebys`.

## Examples

### Basic Examples

```ts
evalChebys(3, 5); // => 115
```

## See Also

[`chebys`](../c/chebys.md).
