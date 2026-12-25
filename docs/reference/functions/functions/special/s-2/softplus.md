# softplus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/scipy-scalar-tail.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/scipy-scalar-tail.ts)

**Surfaces:** functions export

**Usage**

```ts
softplus(x: number): number
softplus(x: number | Float64Array<ArrayBufferLike>): Float64Array
softplus(x: BroadcastArg): number[]
```

**See Also:** [`sindg`](../s-1/sindg.md) · [`tandg`](../t-v/tandg.md) · [`voigtProfile`](../t-v/voigtProfile.md) · [`zetac`](../y-z/zetac.md)
<!-- END GENERATED -->

Softplus `ln(1 + exp(x))` without overflow.

## Details

- Computed without forming `exp(x)`: a large positive `x` returns `x` itself, a large negative one returns `exp(x)`, so the range stays finite for every real `x`. This is `scipy.special.softplus`.
- Accepts a number or a flat vector.

## Examples

### Basic Examples

```ts
softplus(0); // => 0.6931471805599453
softplus(100); // => 100
```

### Scope

```ts
softplus(-100); // => 3.720075976020836e-44
```
