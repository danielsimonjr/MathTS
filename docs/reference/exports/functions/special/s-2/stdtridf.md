# stdtridf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/smirnov-tukey-student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/smirnov-tukey-student.ts)

**Surfaces:** functions export

**Usage**

```ts
stdtridf(p: number, t: number): number
stdtridf(p: number | Float64Array<ArrayBufferLike>, t: number | Float64Array<ArrayBufferLike>): Float64Array
stdtridf(p: BroadcastArg, t: BroadcastArg): number[]
```

**See Also:** [`smirnov`](smirnov.md) · [`smirnovi`](smirnovi.md) · [`tklmbda`](../t-v/tklmbda.md)
<!-- END GENERATED -->

Degrees of freedom of Student's t from a probability.

## Details

- The `df` with `P(T <= t) = p` (`scipy.special.stdtridf`); a solution exists only for `p` strictly between 1/2 and the normal limit `Phi(t)`, and is then unique.

## Examples

### Basic Examples

```ts
stdtridf(0.75, 1); // => 0.9999999999999987
```

## See Also

[`smirnovi`](smirnovi.md).
