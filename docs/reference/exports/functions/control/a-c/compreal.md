# compreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
compreal(sys: LtiModelInput, type: CompanionType = 'c'): StateSpaceModel
```

**See Also:** [`augstate`](augstate.md) · [`canon`](canon.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Companion realization of a transfer function.

## Details

- `'c'` (default) gives the controllable form: ones on the superdiagonal of `A`, the negated denominator coefficients in its last row, `B` the last unit vector, and `C` the numerator coefficients in ascending powers.
- `'o'` gives the transposed, observable form.
- A multi-channel model gets one block per column for `'c'` and per row for `'o'`, built on the common denominator of that channel.
- A type other than `'c'` or `'o'` throws `RangeError`.

## Examples

### Basic Examples

```ts
const r = compreal(tf([5, 4], [1, 3, 2]));
r.A; // => [[0,1],[-2,-3]]
r.B; // => [[0],[1]]
r.C; // => [[4,5]]
```

## See Also

[`canon`](canon.md), [`tf`](../t-z/tf.md), [`ss`](../s-1/ss.md).
