# cascade

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
cascade(...args: [...DigitalFilter[], DigitalFilter | CascadeOptions]): DigitalFilter
```

**See Also:** [`ctf`](../c-2/ctf.md) · [`ctf2zp`](../c-2/ctf2zp.md) · [`ctffilt`](../c-3/ctffilt.md) · [`sos2ctf`](../s-1/sos2ctf.md) · [`zp2ctf`](../z/zp2ctf.md)
<!-- END GENERATED -->

Series connection of digital filters.

## Details

- `cascade(d1, …, dn)` connects `DigitalFilter` objects in series and returns one filter; it keeps second-order sections when all inputs have them or are of order two or less, and polynomials otherwise (MATLAB `cascade`).

## Examples

### Basic Examples

```ts
const d = cascade(digitalFilter({ b: [1, 1], a: [1] }), digitalFilter({ b: [1, 2], a: [1] }));
d.b; // => [1, 3, 2, 0, 0]
```

## See Also

[`ctf`](../c-2/ctf.md) reads the cascade as `B` and `A` rows.
