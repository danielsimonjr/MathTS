# ctffilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
ctffilt(sys: CtfInput, x: Vec, opts: CtffiltOptions & { zi: readonly (readonly number[])[] }): CtffiltStateResult
ctffilt(sys: CtfInput, x: Vec, opts?: CtffiltOptions): number[]
ctffilt(sys: CtfInput, x: number[][], opts?: CtffiltOptions): number[][]
ctffilt(B: number[][], A: number[][], x: Vec, opts: CtffiltOptions & { zi: readonly (readonly number[])[] }): CtffiltStateResult
ctffilt(B: number[][], A: number[][], x: Vec, opts?: CtffiltOptions): number[]
ctffilt(B: number[][], A: number[][], x: number[][], opts?: CtffiltOptions): number[][]
ctffilt(first: CtfInput | number[][], second: number[][] | Vec, third?: Vec | number[][] | CtffiltOptions, fourth?: CtffiltOptions): number[] | number[][] | CtffiltStateResult
```

**See Also:** [`cascade`](../c-1/cascade.md) · [`ctf`](../c-2/ctf.md) · [`ctf2zp`](../c-2/ctf2zp.md) · [`sos2ctf`](../s-1/sos2ctf.md) · [`zp2ctf`](../z/zp2ctf.md)
<!-- END GENERATED -->

Filter with a cascaded transfer function.

## Details

- `ctffilt(B, A, x, zi?)` filters section by section with the direct-form II transposed structure, feeding each section's output into the next (MATLAB `ctffilt`); with `zi` the result also holds `zf`.

## Examples

### Basic Examples

```ts
ctffilt({ B: [[1, 1]], A: [[1, 0.5]] }, [1, 2, 3]); // => [1, 2.5, 3.75]
```

## See Also

[`ctf`](../c-2/ctf.md) names the cascade rows.
